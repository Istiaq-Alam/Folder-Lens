# Web Application Security Benchmark (October 2026)

**Audit date:** 2026-10-16 (historical snapshot; not current deployment evidence).

**Scope:** code-level verification of security controls in
`functions/api/[[path]].js` (~6,100 lines), `functions/_middleware.js`,
`_headers`, `wrangler.toml`, the admin pages, and the prior security
audits (see `docs/SECURITY-AUDIT-COMBINED.md`, `docs/SECURITY-AUDIT-2026-10-13.md`,
`docs/SECURITY-AUDIT-2026-10-10.md`). Later changes are tracked in the combined report §31.

**Method:** every control referenced in this document was verified in the actual
source, not taken from documentation. File/line anchors are given so any reader
can re-verify in seconds.

---

## Overall benchmark: **7.8 / 10 — Strong**

For a club platform with a 110+ route serverless backend, this is well above
typical. Three audits in the last 30 days (SEC-001 → SEC-023 referenced in live
code comments) confirm an active remediation loop, not paper compliance.

---

## OWASP Top 10 (2021) category scores

| # | Category | Score | Verified evidence |
|---|----------|-------|-------------------|
| A01 | Broken Access Control | **8.5** | 3-role RBAC enforced server-side on every admin route (`execGate`); R2 proxy gates `members/**` behind an admin session (`[[path]].js` L3702–3706); password-confirmed destructive deletes (SEC-020); CORS locked to production/preview/localhost allowlist (SEC-013 fix, L40–53 — the old "echo any origin + credentials" hole is closed) |
| A02 | Cryptographic Failures | **7.0 (historical)** | QR tokens: 100-bit `crypto.getRandomValues`, stored SHA-256-hashed and AES-GCM encrypted at rest with `IDCARD_SECRET`; Gmail refresh token AES-GCM-encrypted in D1; OTPs hashed, never stored raw. At this audit date admin passwords used single-pass salted SHA-256; current repository uses PBKDF2-SHA-256 and upgrades legacy hashes on successful login (combined report §31). Deployment remains unverified |
| A03 | Injection | **8.5** | Zero string-concatenated or template-literal SQL feeding `prepare()` — all queries parameterized via `.bind()`; uploads re-validated by magic bytes (`fileIs`, L991) + content-type pinning; CSP blocks inline-script injection vectors |
| A04 | Insecure Design | **8.0** | QR states decided server-side only (public page cannot mutate state); contact bot-trap + `ndubcc_contact_ts` honeypot; one-auto-email-per-record invariant; a mail failure never reverses a business action; refund re-admission requires explicit re-approval |
| A05 | Security Misconfiguration | **8.5** | CSP with `frame-ancestors 'none'`, `object-src 'none'`, `base-uri/form-action 'self'`; HSTS 1y + includeSubDomains; `X-Frame-Options: DENY`; nosniff; strict Referrer-Policy; camera/mic/geolocation denied by Permissions-Policy; all secrets via `wrangler pages secret` (no IDs/keys in `wrangler.toml`); admin JS/CSS served `no-store` so a stale auth gate can never paint. **Weak spot:** `'unsafe-inline'` in `script-src` |
| A06 | Vulnerable Components | **6.0** | Integrity attributes (`sha384`) on CDN bundles; Google Fonts proxied through an SSRF-whitelisted same-origin endpoint; `npm audit` run on 2026-10-27 reports **0 known vulnerabilities**. **Remaining:** no CI job runs `npm audit` on each push, and jQuery 3.7.1 / Bootstrap are pinned but not tracked by that audit |
| A07 | Identification & Auth Failures | **8.0 (historical)** | Login rate limit 5/min/IP + 10-min backstop; OTP short-lived/single-use; 7-day secure sessions. Current repository adds email-token ownership activation before a new admin can set a password or use Google sign-in, and applies PBKDF2 password hashing. **Remaining:** no MFA and deployment is not verified |
| A08 | Software & Data Integrity | **7.0** | Certificate files password-confirmed deletable; template/media file types verified before R2 storage; audit trail for every privileged action. **Weak spot:** no CI pipeline guarding deploy integrity |
| A09 | Logging & Monitoring | **8.5** | `security_log` records login ok/fail, rate-limited, forbidden, and delete-confirm-fail events; IPs stored as **salted hashes** (L760), never raw; latest 200 events visible to the super admin; the clear-log action is itself password-confirmed and audited |
| A10 | SSRF | **7.5** | The one outbound-fetch surface (the Google Fonts proxy) is host-whitelisted |
| — | CSRF | **7.5** | No explicit CSRF tokens, but layered implicit defenses: `SameSite=Lax` cookies (cross-site POSTs carry no session), JSON-required bodies, and a CORS allowlist that never echoes foreign origins — a classic form-CSRF would land unauthenticated |

---

## Verified strengths

1. **Secrets hygiene** — `IDCARD_SECRET`, `GOOGLE_CLIENT_ID/SECRET`, VAPID keys
   are exclusively Wrangler secrets; nothing in `wrangler.toml` or the repo.
2. **Upload pipeline** — extension/MIME is a pre-filter only; actual kind is
   decided by magic bytes, content types are pinned, and R2 keys are event- and
   id-scoped.
3. **OTP & reset hygiene** — hashed single-use OTPs, tight TTL, resend throttle,
   attempt counters, and expired-token sweeps.
4. **Session lifecycle** — server-side token table, HttpOnly/Secure/Lax cookies,
   a JS-readable *non-credential* hint marker for the pre-render gate, bfcache
   Back-button protection, and `location.replace()` after logout so the
   dashboard is never in history.
5. **Privileged-action attestations** — destructive deletes, refund confirm,
   CSV download password gates; all rate-limited and audited.
6. **Data minimization on public surfaces** — the verification page exposes
   only name/IDs/program/photo/status/validity; member documents are admin-only.

## Gaps that matter (prioritized)

1. **Historical password-hashing gap (medium-high at this audit date)** — the `s1$` single-pass SHA-256 scheme has since been replaced in the current repository by PBKDF2-SHA-256 (`crypto.subtle.deriveBits`, 310k iterations) with transparent legacy upgrade. Current code status and deployment caveat are in the combined audit §31.
2. **No MFA for admins (medium)** — a second factor (TOTP, or an emailed
   OTP-on-new-device challenge) caps the blast radius of a phished NDUB mailbox,
   which is the realistic attack path given the domain-restricted login.
3. **No dependency/CI security loop (medium-low)** — a manual `npm audit` on
   2026-10-27 found 0 known vulnerabilities, but nothing runs it automatically.
   Add a GitHub Action that runs `npm audit` / `osv-scanner` against
   `Computer-Club/` and the admin PWA bundle on every push, and fails the build
   on known CVEs.
4. **`unsafe-inline` in CSP (low)** — migrate the handful of remaining inline
   scripts to nonce/hash policies via `_middleware.js` so `script-src` can drop
   the directive.

## Non-verified assumptions

Cloudflare dashboard settings (WAF custom rules, Turnstile, bot-fight mode) and
the Gmail/Workspace account posture live outside this repository and are not
reflected in the scores above. The benchmark is strictly code-level.

---

**Update 2026-10-27:** `npm audit` (run by the maintainer) reports 0 known vulnerabilities. The dependency row and gap 3 above reflect this. Scores are not re-weighted, because the rest of this snapshot is unchanged. Semgrep and OWASP ZAP scans were not run on this date, so the web-application findings in this document are unchanged.

*Historical benchmark snapshot. The PBKDF2 migration and admin email activation are present in current repository code (see combined audit §31); production deployment and the CI/dependency-scanning recommendation remain to be verified.*
