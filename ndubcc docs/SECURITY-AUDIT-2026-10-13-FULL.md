# Security Audit — Full Review (2026-10-13)

- **Target:** NDUBCC website, serverless API, admin dashboard, and deployment config (`https://ndubcc.pages.dev`).
- **Type:** Authorized defensive review of the owner's own project. Code review plus targeted static checks.
- **Application code modified during this audit:** NO. Fixes made earlier on this date are listed in §4 and are already in `HEAD`.
- **Location:** this report sits in the repo-root `docs/` folder, outside `Computer-Club/`. Everything inside `Computer-Club/` is deployed publicly.
- **Historical snapshot:** this report records the 2026-10-13 code review. The 2026-10-22 SEC-003 repository-code status is updated in `SECURITY-AUDIT-COMBINED.md` §27; production deployment is unverified.

---

## 0. Executive Summary

The codebase is in good shape. SQL is parameterized, admin routes check auth and role on the server, sessions use 192-bit random tokens in `HttpOnly`/`Secure`/`SameSite=Lax` cookies, rate limiting covers the sensitive public endpoints, CORS uses an allowlist, and internal files are blocked at the edge.

Open items are hardening gaps, not active exploits:

| Severity | Open item |
|---|---|
| HIGH (historical; remediated in repository code, deployment unverified) | Membership application email proof was checked only in the browser (SEC-003) |
| MEDIUM | Passwords use single-round salted SHA-256, not a slow KDF (SEC-005) |
| MEDIUM | CSP still allows `'unsafe-inline'` scripts (§5.2) |
| LOW | `IDCARD_SECRET` / `GMAIL_ENCRYPTION_KEY` need to be set in production; no startup check across all secrets (§5.4) |
| LOW | Duplicate-student-ID protection is application-level only; no schema-level UNIQUE found (SEC-004 remainder) |
| LOW | Login rate limit is per IP, not per account |

**Counts at the 2026-10-13 review date:** Critical 0 · High 1 (accepted at that time) · Medium 2 open · Low 3 open. These are historical counts; SEC-003 has since been remediated in repository code, with production deployment unverified.

---

## 1. Scope

| Component | Location | Reviewed |
|---|---|---|
| Static site | `Computer-Club/*.html`, `pages/`, `programs/`, `assets/` | Yes (headers, inline scripts, CSP) |
| Admin dashboard | `Computer-Club/admin/` | Yes (service worker, boot logic, chart toggle) |
| API router | `Computer-Club/functions/api/[[path]].js` | Yes (CORS, rate limits, error handler, hashing, CSV export) |
| Middleware | `Computer-Club/functions/_middleware.js` | Yes (blocklist, headers) |
| Gmail service | `Computer-Club/functions/lib/gmail.js` | Yes (encryption key handling) |
| Headers | `Computer-Club/_headers` | Yes |
| Database schema / seeds | `schema.sql`, `migrations/`, `seed-*.sql` | Yes (public exposure) |
| Env templates | `.env.example`, `.dev.vars.example`, `.gitignore` | Yes |

**Not tested:**
- Authenticated behaviour (no admin credentials available) — authorization is from code review.
- Live production requests in this pass.
- Cloudflare dashboard settings (WAF, Access, HSTS toggle).
- D1/R2 consoles and stored data.
- Dependency scan: there is no `package.json`, so no `npm audit` was possible.

---

## 2. Methodology

- Read the API router, middleware, headers, and the Gmail service in full.
- Grep sweeps for hardcoded credentials, DB connection strings, raw error returns, dynamic SQL, `eval`, and `innerHTML` sinks.
- Enumerated every `rateLimited(` call site and checked its window and limit.
- Checked the CSV export escape path and the blocklist paths in the middleware.
- `node --check` on the changed files (§4).

---

## 3. Findings by Area

### 3.1 Authentication
- Session tokens: 192-bit random, `HttpOnly`, `Secure`, `SameSite=Lax`, 7-day expiry. **Good.**
- Google admin sign-in verifies the RS256 ID token against Google JWKS, including audience, issuer, expiry, and `email_verified`. **Good.**
- Login: 5 attempts/min per IP, plus a slow limit of 20 per 10 min per IP. Password reset: 3/hour per IP. OTP verify: 20/hour. Reset-password: 5 per 10 min. **Good, but per IP only.**
- Password change invalidates other sessions and logout deletes the session row (per the 2026-10-04 audit; not re-tested this pass). **Good.**
- **OPEN — SEC-005 (MEDIUM):** `hashPassword()` is `s1$<salt>$sha256(salt:pw)`, a single SHA-256 round. There is no PBKDF2 in the code (grep count: 0). Leaked hashes can be cracked quickly.
  - Fix: PBKDF2-SHA-256 via WebCrypto at 100k+ iterations, with transparent upgrade on the next successful login.

### 3.2 Authorization
- All `/api/admin/*` routes call `requireAuth()`. Destructive and user-management actions require `super_admin` or the matching permission. **Good.**
- No IDOR found: object access is checked against the session role, not a client-supplied user ID.
- Delete-confirmation endpoints are rate limited (5 per 10 min per user).
- At this report's review date, the membership gate (SEC-003) was client-side only. It was later remediated in repository code; see the current status note in `SECURITY-AUDIT-COMBINED.md` §27.

### 3.3 Injection and output encoding
- Parameterized SQL throughout. Dynamic `UPDATE` clauses use whitelisted column names. **Good.**
- **FIXED — SEC-008 (CSV formula injection):** the export `csvEsc` prefixes `'` to cells starting with `= + - @ TAB CR` (line ~2889). Verified present.
- **FIXED — SEC-007 (stored XSS via admin fields):** admin-authored HTML is escaped with `esc()`. Prior fix confirmed.
- Contact-form HTML guard (blocklist of script/iframe/event-handler/`javascript:` patterns) runs before the insert. It is a blocklist, so it is defence in depth only (see the 2026-10-13 change audit).

### 3.4 Error handling and information leakage
- **FIXED — SEC-009:** the global catch returns `Something went wrong. Please try again in a moment.` plus a correlation ID. Details go to `console.error` only.
- Remaining `e.message` uses are server logs or the admin-only email log. **Acceptable.**
- **OPEN (minor):** some `:id` routes use `Number()` without a NaN guard, so non-numeric IDs can still reach the 500 handler instead of returning 400. Not verified exhaustively.

### 3.5 Deployment exposure
- **FIXED — SEC-001:** `_middleware.js` returns 404 for `/wrangler.toml`, `/schema.sql`, `/seed-admins.sql`, `/seed-committee-12.sql`, `/.assetsignore`, `/.dev.vars`, `/migrations/*`, `/functions/*`, `/scripts/*`, `/workers/*`, `/Templates/*`, `/.temp/*`, any `*.sql`, and dotfiles other than `/.well-known/`. That covers `.env.example` and `.dev.vars.example`.
- `seed-admins.sql` now contains no real email addresses; admin accounts are created in D1 directly.
- `.gitignore` excludes `.dev.vars`.

### 3.6 CORS and headers
- **FIXED — SEC-002:** CORS echoes the `Origin` only for `https://ndubcc.pages.dev`, its preview subdomains, and local `wrangler pages dev`. Other origins get no `Access-Control-Allow-Origin`. `Vary: Origin` is set. **Good.**
- `_headers` (current):
  - `X-Frame-Options: DENY`, `frame-ancestors 'none'` — nothing frames the site's own pages.
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
  - API responses get HSTS, `X-Frame-Options`, and a JSON-only CSP from the middleware.
- **OPEN — §5.2:** CSP `script-src` still includes `'unsafe-inline'`.

### 3.7 Membership and identity
- **Historical finding — SEC-003 (HIGH, accepted by owner on 2026-09-25; status at 2026-10-13):** the API accepted any `@ndub.edu.bd` / `@student.ndub.edu.bd` address without proof of ownership. The finding was remediated in repository code on 2026-10-22: the form submits the Google ID token, and the API verifies it and binds the verified NDUB email to the submitted address. The production deployment was not checked; see `SECURITY-AUDIT-COMBINED.md` §27.

- **PARTIAL — SEC-004:** duplicate applications are rejected in code (email or student ID match returns 409) before insert. No schema-level UNIQUE on `student_id` was found in `schema.sql` or `migrations/`, so a race between two concurrent submissions is not covered by the database.
- Club IDs are deterministic by design (SEC-016). QR verification uses independent random tokens stored as SHA-256 hashes. **Good.**

### 3.8 Rate limiting
- 21 call sites cover login, activation, password reset, OTP verify, Google login, contact (10/hour per IP), verify (300/10 min), RSVP (30/hour per IP), membership (20/hour per IP), club-ID lookup (60/hour), delete request/confirm, and cleanup.
- The limiter is fail-open by design, so a D1 outage does not take the API down. This is a deliberate trade-off.

### 3.9 Storage and uploads
- R2 is not public. `members/*` requires an admin session. **Good.**
- Uploads are validated by magic bytes (PNG/JPEG/GIF/WebP/PDF). SVG is excluded. **Good.**

### 3.10 Service worker and admin PWA
- `admin-sw.js` never intercepts `/api/*`, so session traffic is never cached.
- The offline fallback is self-contained HTML with a 503 status, and it never serves another admin page's cached body.
- Cache names are version-scoped, and old caches are deleted on activate.
- Push notifications are shown through `showNotification()` as plain text, so the payload cannot inject HTML. The payload content was not separately reviewed for sensitive detail.

### 3.11 Database
- Binding-based access (`env.DB`). There are no connection strings, open ports, or default credentials in the repo. TLS is handled by Cloudflare.
- Sessions are purged opportunistically at login. Acceptable.

### 3.12 Secrets and configuration
- No hardcoded secrets found in the repo. The Google client ID is served intentionally through `/api/admin/config`.
- **FIXED:** `IDCARD_SECRET` missing no longer stores the ID-card token in plaintext. The request now throws and returns a generic 500.
- **FIXED:** `GMAIL_ENCRYPTION_KEY` missing used to pass the check, because `String(undefined)` is `"undefined"`. It now throws in production. The dev fallback applies only on localhost.
- **OPEN:** Pages Functions cannot refuse to start. Missing `VAPID_*`, `GOOGLE_CLIENT_ID`, or the two keys above only break the features that depend on them. There is no startup check across all variables.

---

## 4. Fixes Applied on 2026-10-13 (already in HEAD)

| Item | Change |
|---|---|
| Chart default | Charts show by default; only an admin's saved "off" hides them |
| PWA charts offline | Chart.js and dashboard scripts are precached; URLs verified to match |
| Frame protection | `X-Frame-Options: DENY` on static and `/api/` responses; `frame-ancestors 'none'` |
| HSTS | Added to API responses |
| `IDCARD_SECRET` | Fail closed instead of storing plaintext |
| `GMAIL_ENCRYPTION_KEY` | Fixed the `String(undefined)` bug; fail closed in production |

Syntax checks (`node --check`) passed for the API, middleware, and `gmail.js`.

---

## 5. Open Items and Recommendations

### 5.1 Password hashing — SEC-005 (MEDIUM)
Move to PBKDF2-SHA-256 (100k+ iterations) using WebCrypto, store with a new `pbkdf2$` prefix, verify old `s1$` hashes, and upgrade on successful login.

**Verify after fix:** new hashes start with `pbkdf2$`; old-format accounts still log in and are upgraded.

### 5.2 CSP `'unsafe-inline'` (MEDIUM)
Several pages rely on inline scripts. Removing `'unsafe-inline'` needs those scripts moved to files, or nonce/hash-based CSP.

### 5.3 Membership email proof — SEC-003 (HIGH at original review; remediated in repository code)
The 2026-10-13 audit recorded the then-existing browser-side gate and owner acceptance. On 2026-10-22, the repository was updated to require server verification of Google's ID token on `POST /api/membership` and exact binding of its verified NDUB email to the submitted address. Focused local tests passed; production deployment remains unverified. See `SECURITY-AUDIT-COMBINED.md` §27.

### 5.4 Secrets and startup checks (LOW)
- Set `IDCARD_SECRET` and `GMAIL_ENCRYPTION_KEY` in Cloudflare Pages secrets before go-live.
- Consider a single config check that reports missing secrets in the admin dashboard.

### 5.5 Student-ID uniqueness (LOW)
Add a UNIQUE index on `membership.student_id` if the club allows one membership per NDUB ID. This closes the concurrent-submission race.

### 5.6 Per-account login limit (LOW)
Add a per-username counter alongside the per-IP limit, so distributed attempts against one account are also throttled.

### 5.7 Input routes (LOW)
Add a NaN/non-numeric guard to every `:id` route so bad input returns 400, not 500.

---

## 6. Limitations

- **Authenticated behaviour** was not tested live; authorization findings come from code review.
- **No live-site test in this pass.** The 404 blocklist, headers, and fail-closed secret behaviour are verified in code, not against the deployed site.
- **No browser test** of the dashboard charts or the installed PWA offline.
- **No automated test suite or typecheck script** exists in the project, so none was run.
- **No dependency audit:** there is no `package.json`.
- **Cloudflare dashboard settings** (WAF, Access, HSTS toggle) were not reviewed.

---

## 7. Pre-Go-Live Checklist

- [ ] Set `IDCARD_SECRET` and `GMAIL_ENCRYPTION_KEY` in Pages secrets.
- [ ] Confirm `/.env.example`, `/.dev.vars.example`, `/schema.sql`, `/seed-admins.sql`, `/wrangler.toml`, `/functions/` return 404 on the live site.
- [ ] Confirm the live response includes `X-Frame-Options: DENY` and HSTS, and that a foreign-origin preflight gets no `Access-Control-Allow-Origin`.
- [ ] Smoke-test one ID-card issue and one Gmail send with the secrets set.
- [ ] Load the admin dashboard in a browser and confirm the charts show by default.

---

## 8. Verdict

| Area | Status |
|---|---|
| Authentication | ✅ Good; PBKDF2 upgrade open (SEC-005) |
| Authorization | ✅ Good |
| Injection / encoding | ✅ Good; CSV formula injection fixed |
| Error leakage | ✅ Fixed |
| Deployment exposure | ✅ Fixed |
| CORS | ✅ Fixed (allowlist) |
| Headers / CSP | ⚠️ Good, but CSP still has `'unsafe-inline'` |
| Membership identity | ✅ SEC-003 remediated in repository code; production deployment unverified. Duplicate race open. |
| Rate limiting | ✅ Good; per-IP only for login |
| Storage | ✅ Good |
| Secrets | ⚠️ Fail-closed for two keys; no global startup check |

**Overall (2026-10-13 snapshot): PASS with open hardening items.** At that date, SEC-003 was accepted; it was later remediated in repository code (deployment unverified). The remaining medium and low items in §5 should be scheduled.
