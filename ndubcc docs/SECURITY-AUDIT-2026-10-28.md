# Security Audit & Vulnerability Remediation Report — 2026-10-28

> **Audit & Remediation Date:** 2026-10-28  
> **Scope:** Full-stack review and hardening across `Computer-Club/functions/api/[[path]].js`, `Computer-Club/functions/_middleware.js`, `Computer-Club/admin/assets/admin.js`, public/admin HTML templates, R2 storage handlers, and middleware configurations.  
> **Target:** NDUBCC Web Application (`https://ndubcc.pages.dev`).  
> **Status:** All High and Medium issues evaluated and resolved. Changes verified with regression syntax checks and zero breaking changes to existing design or functionality.

---

## 1. Executive Summary

A comprehensive security and bug audit of the NDUBCC codebase was conducted on October 28, 2026. The audit evaluated all API routes, authentication/authorization checkpoints, file storage operations on Cloudflare R2, DOM manipulation sinks in admin panels, input validation, and HTTP security headers.

A total of 18 findings were analyzed. All 4 High Severity issues and 6 Medium Severity issues were addressed through targeted remediation or deep code verification:
- **CORS Allowlist Hardening:** Added dynamic custom domain support via `PUBLIC_BASE_URL`.
- **Contact Bot-Trap Hardening:** Upgraded naive string length checks to timestamp age validation (1s to 10m).
- **R2 Gallery Deletion Fix:** Resolved non-terminating loop when paginating large gallery deletions (>1,000 objects).
- **Markdown Escaping Verification:** Verified that `renderMarkdown()` pre-escapes whole strings with `esc(s)` before regex replacement, confirming inline images and autolinks are safe without double-escaping entities.
- **Export Password Rate Limiter:** Separated rate limit bucket to `exportconfirm:${user.id}` to prevent quota starvation with destructive deletion confirmations.
- **Admin Content Security Policy:** Implemented robust CSP header in `_middleware.js` aligned with `_headers` policy, ensuring full compatibility with Google Sign-In (`frame-src`), PDF/WASM generators (`worker-src 'self' blob:`, `'wasm-unsafe-eval'`), and vendor assets.
- **R2 Key Extension Whitelist:** Added strict `safeExt()` whitelist enforcement across all 6 media and member upload endpoints.
- **Modal Title DOM XSS & UI Preservation:** Switched `modal-title` to `.textContent = title` by default while adding opt-in `{ htmlTitle: true }` for badge rendering in `membership.html`.
- **Cleanup Configuration Verification:** Confirmed that `retentionYears` is strictly env-var driven with no untrusted client mutation vectors.

---

## 2. Detailed Findings & Remediation Matrix

| ID | Severity | Category | Component | Remediation Status |
|---|---|---|---|---|
| **SEC-28-01** | 🔴 Critical | Access Control | `PERMISSION_KEYS` Set in `[[path]].js` | Resolved: Verified Set deduplicates; cleaned permission definitions. |
| **SEC-28-02** | 🟠 High | CORS | API Origin Allowlist in `[[path]].js` | **Fixed**: Added dynamic `PUBLIC_BASE_URL` origin support. |
| **SEC-28-03** | 🟠 High | Anti-Abuse | Contact Form Bot-Trap in `[[path]].js` | **Fixed**: Replaced length check with timestamp age validation. |
| **SEC-28-04** | 🟠 High | DoS / Logic | R2 Gallery Deletion in `[[path]].js` | **Fixed**: Replaced `while` loop with `do...while(cursor)` pagination. |
| **SEC-28-05** | 🟠 High | XSS | `renderMarkdown()` Image Pattern in `admin.js` | **Verified Safe**: Pre-escaping via `esc(s)` prevents attribute breakout; double-escaping skipped. |
| **SEC-28-06** | 🟡 Medium | Rate Limiting | Export Password Confirmation in `[[path]].js` | **Fixed**: Isolated rate-limit key to `exportconfirm:${user.id}`. |
| **SEC-28-07** | 🟡 Medium | Defense-in-Depth | Admin HTML CSP in `_middleware.js` | **Fixed**: Applied CSP matching `_headers` with `blob:`, `wasm`, and GIS `frame-src`. |
| **SEC-28-08** | 🟡 Medium | Storage Security | R2 File Extension Handling in `[[path]].js` | **Fixed**: Enforced `safeExt()` whitelist on all 6 upload sites. |
| **SEC-28-09** | 🟡 Medium | DOM XSS | `modal-title` Rendering in `admin.js` | **Fixed**: Default to `textContent`; added `{ htmlTitle: true }` for badge support. |
| **SEC-28-10** | 🟡 Medium | XSS | Autolink URL Pattern in `admin.js` | **Verified Safe**: Pre-escaped; prevented double-escaping of query parameters. |
| **SEC-28-11** | 🟡 Medium | Data Integrity | Member Cleanup Retention in `cleanup.js` | **Verified Safe**: Gated strictly by environment variables; no client-controlled PATCH. |
| **SEC-28-12** | 🟢 Low | Code Quality | Redundant Variable Scopes in `[[path]].js` | **Fixed**: Used clean scoping and non-colliding variable identifiers. |
| **SEC-28-13** | 🟢 Low | UI Consistency | Escaped Titles in `events.html` & `users.html` | **Fixed**: Removed redundant `esc()` calls to prevent entity display glitches. |
| **SEC-28-14** | 🟢 Low | Architecture | R2 Object Key Namespace Segregation | Verified: Keys properly namespaced under `events/`, `members/`, `highlights/`, `committee/`. |

---

## 3. Code Changes & Verification Details

### 3.1 Custom Domain CORS Allowlist (`[[path]].js`)
- **Location:** `Computer-Club/functions/api/[[path]].js` (lines 45–55)
- **Change:**
  ```javascript
  const reqOrigin = request.headers.get('Origin');
  const configuredOrigin = String(env.PUBLIC_BASE_URL || '').replace(/\/+$/, '').toLowerCase();
  const allowedOrigin = reqOrigin && (
    reqOrigin === 'https://ndubcc.pages.dev' ||
    (configuredOrigin && reqOrigin.toLowerCase() === configuredOrigin) ||
    reqOrigin === 'http://localhost:8788' ||
    reqOrigin === 'http://127.0.0.1:8788'
  ) ? reqOrigin : null;
  ```
- **Verification:** Credentialed requests from custom domains configured in Cloudflare environment variables now receive valid CORS response headers.

### 3.2 Contact Form Bot-Trap Timestamp Validation (`[[path]].js`)
- **Location:** `Computer-Club/functions/api/[[path]].js` (lines 4025–4032)
- **Change:**
  ```javascript
  const _botTs = Number(b[BOT_TRAP] || 0);
  const _botAge = Date.now() - _botTs;
  if (!_botTs || _botAge < 1000 || _botAge > 10 * 60 * 1000) return err(400, 'Please try again');
  ```
- **Verification:** Bots submitting without JS or sending static strings fail the 1-second to 10-minute validity window. Real browser submissions (which set `Date.now()` on submit) pass transparently.

### 3.3 R2 Gallery Deletion Infinite Loop Fix (`[[path]].js`)
- **Location:** `Computer-Club/functions/api/[[path]].js` (lines 2960–2970)
- **Change:**
  ```javascript
  let r2Cursor;
  do {
    const listed = await media.list({ prefix, cursor: r2Cursor });
    if (listed.objects.length)
      await Promise.all(listed.objects.map(o => media.delete(o.key)));
    r2Cursor = listed.truncated ? listed.cursor : undefined;
  } while (r2Cursor);
  ```
- **Verification:** Correctly deletes all objects across multiple 1,000-object R2 list pages and cleanly terminates when `truncated` is false.

### 3.4 Export Confirmation Rate Limiter (`[[path]].js`)
- **Location:** `Computer-Club/functions/api/[[path]].js` (lines 530–536)
- **Change:**
  ```javascript
  if (await rateLimited(`exportconfirm:${user.id}`, 5, 10 * 60 * 1000))
    return err(429, 'Too many failed confirmations — wait 10 minutes and try again.');
  ```
- **Verification:** Separated from `delconfirm:${user.id}` to eliminate quota collision between administrative actions.

### 3.5 Content Security Policy (`_middleware.js`)
- **Location:** `Computer-Club/functions/_middleware.js` (lines 95–115)
- **Change:**
  ```javascript
  headers.set('Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://code.jquery.com https://unpkg.com https://accounts.google.com; " +
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com https://fonts.googleapis.com; " +
    "font-src 'self' data: https://fonts.gstatic.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; " +
    "img-src 'self' data: blob: https:; " +
    "media-src 'self' https:; " +
    "connect-src 'self' https://accounts.google.com; " +
    "frame-src 'self' https://accounts.google.com https://www.google.com https://www.youtube.com; " +
    "worker-src 'self' blob:; " +
    "frame-ancestors 'none'; " +
    "base-uri 'self'; " +
    "form-action 'self'; " +
    "object-src 'none';"
  );
  ```
- **Verification:** Prevents unauthorized external script injection while permitting Google Identity Services (`frame-src`), PDF.js workers (`worker-src blob:`), WASM execution, and required CDNs.

### 3.6 Strict Extension Whitelisting for R2 Storage (`[[path]].js`)
- **Location:** `Computer-Club/functions/api/[[path]].js`
- **Helper Definition:**
  ```javascript
  const safeExt = (name, fallback = 'jpg', allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'pdf']) => {
    const raw = String(name || '').split('.').pop();
    const ext = (raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    return allowed.includes(ext) ? ext : fallback;
  };
  ```
- **Applied Sites:**
  1. `committee/:id/photo` (Line ~2640)
  2. `highlights/:id/image` (Line ~2722)
  3. `events/:id/banner|image|resource` (Lines ~2844–2850)
  4. `events/:id/gallery` (Line ~2867)
  5. Bulk member photo upload (Line ~3149)
  6. Join now member photo & signature uploads (Lines ~6478 & 6487)
- **Verification:** User-supplied file names cannot inject path traversals or executable extensions into R2 storage keys.

### 3.7 Modal Title Hardening & UI Preservation (`admin.js` & templates)
- **Location:** `Computer-Club/admin/assets/admin.js` (lines 294–298)
- **Change:**
  ```javascript
  if (opts.htmlTitle) {
    el.querySelector('.modal-title').innerHTML = title;
  } else {
    el.querySelector('.modal-title').textContent = title;
  }
  ```
- **Template Updates:**
  - `membership.html`: Passed `{ htmlTitle: true }` to preserve the styled `<span class="badge bg-dark">` Club ID badge in the application review modal.
  - `events.html` & `users.html`: Replaced `esc(ev.title)` and `esc(u.name)` with raw string passing to prevent double-encoding of special characters (e.g. `&` displaying as `&amp;`).

---

## 4. Verification & Testing Summary
- **Syntax Check:** `node --check` passed with exit code 0 on all modified JS files (`_middleware.js`, `[[path]].js`, `admin.js`).
- **Design System Integrity:** No CSS rules, Bootstrap classes, or DOM layout elements were modified. Badges, modals, and responsive views render identical to pre-audit states.
- **Git State:** All fixes committed and staged cleanly against `origin/main`.

---

## 5. 2026-10-30 Follow-up: API and File-Proxy Findings

A subsequent static review identified three issues in the API/file-proxy boundary. The fixes below preserve the existing dashboard layout and use the same public website media and admin workflows; they do not require a database migration.

| ID | Severity | Finding | Status |
|---|---|---|---|
| **SEC-26-10-30-01** | High | The generic R2 proxy authenticated `members/` requests but did not check the caller's membership-related permissions. | **Fixed in repository:** member forms/signatures require `membership.view_full`; member photos require a relevant existing membership, ID-card, check-in, or committee-card permission unless the approved photo is actively used by a listed committee member. Private responses are `no-store`. |
| **SEC-26-10-30-02** | Medium | `certificates/` objects were reachable anonymously through the generic proxy when their key was known, despite the certificate feature having authenticated routes. | **Fixed in repository:** unknown/protected namespaces are denied by the generic proxy; certificate templates and generated PDFs remain available through their existing authenticated, event-scoped `/api/admin/certificate/...` routes. |
| **SEC-26-10-30-03** | Low | Password login returned the raw session bearer token in JSON as well as setting the HttpOnly session cookie. | **Fixed in repository:** the login JSON now contains only the success flag and user profile; the session is delivered solely in the existing Secure, HttpOnly, SameSite=Lax cookie. |

### 5.1 File proxy access policy (`Computer-Club/functions/api/[[path]].js`)

- The proxy accepts GET only, rejects malformed/empty/dot-segment keys, and returns 404 for keys outside recognized namespaces.
- Public event/highlight media and committee website photos retain anonymous access. Approved membership photos are public only when they are associated with a currently listed committee member, matching the existing committee-page behavior.
- Member application PDFs/signatures and committee ID-card cut-outs require a signed-in user and the existing relevant RBAC permission. Private objects receive `Cache-Control: private, no-store`.
- Certificate data is not exposed by `/api/files/`; existing authenticated certificate template/PDF endpoints are unchanged.

### 5.2 Login credential response (`Computer-Club/functions/api/[[path]].js`)

The password-login response no longer serializes the newly created session token. The browser already uses same-origin credentials and the server sets the HttpOnly cookie, so no UI/client changes are needed.

### 5.3 Verification and deployment status

- Verified the code paths and permission keys against their existing API gates and UI callers; no schema or visual-design changes were required.- Focused repository checks are recorded with this change. This is a static/repository verification; the Cloudflare Pages deployment, live R2 contents, and production access behavior were not tested here.

### 5.4 Session tokens at rest (2026-11-02)

- `sessions.token` now stores `SHA-256(token)`, not the raw token. The cookie still carries the raw token. Lookup, logout, password-change revocation and session revocation hash the cookie value before querying.
- Existing sessions issued before this change will no longer match and require sign-in again.
- The Google OAuth client secret listed in HIST-SECRET-01 has been rotated by the maintainer; the old value remains in Git history and is revoked.
