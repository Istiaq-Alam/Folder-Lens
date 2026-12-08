# Security Audit — 2026-10-13 (confirmation)

**Audit date:** 2026-10-13 (historical snapshot; this is not the current security status).

**Scope:** the three changes delivered in that session — (1) markdown rendering + a sandboxed
HTML preview in the admin messages inbox, (2) the contact-form HTML-injection guard at
`POST /api/contact`, (3) the admin boot-resilience fixes (`admin.js`, `dashboard.html`,
`admin-pwa.js`, `admin/admin-sw.js`, page version bumps). Every finding below was
**re-verified by automated tests on that date**; run commands and exit statuses are listed
inline so the audit can be re-executed by anyone. Later auth/security remediations are
tracked in `SECURITY-AUDIT-COMBINED.md` §§27–31.

---

## 1. Contact-form HTML-injection guard — ✅ CONFIRMED

**File:** `Computer-Club/functions/api/[[path]].js`

- New `DANGEROUS_HTML_RE` rejects visitor messages (and subjects) containing
  `<script>`, `<style>`, `<iframe>/<frame>`, `<object>/<embed>/<applet>`, `<meta>/<link>/<base>`,
  `<form>/<template>`, `<svg>/<math>`, any event-handler attribute (`on\w+=`),
  `javascript:` URLs and `data:text/html` URLs — **before** the D1 `INSERT`, so
  injected content never even lands in the inbox.
- Placement asserted in the audit: the guard runs before the rate-limit call and the
  `INSERT INTO contact_messages` statement.
- Allowed content stays generous for real visitors: plain text, Markdown, and basic
  formatting tags (`<b>`, `<i>`, `<a href=https://…>`).

**Verification evidence (2026-10-13, `EXIT=0`):** 16 dangerous patterns — including
mixed-case `JaVaScRiPt:`, `data:text/html`, `<svg onload=…>`, `<math href=javascript:…>`
— all blocked; 0 false positives on benign inputs (`"<3"`, markdown, `a<b` comparisons,
`mailto:` links, quoted ```` ```<span> ``` ```` code samples).

**Residual risk (accepted):** the guard is a blocklist, not a full HTML parser. Tags not
on the list (e.g. `<b>, <u>, <table>, <img src=https://…>`) still reach the inbox — but
they are rendered only through the layered pipeline described in §2, so even a novel
bypass string cannot execute in an admin session (defense in depth: blocklist →
escape-first markdown → allow-list sanitizer → sandboxed iframe).

## 2. Admin messages inbox (markdown + HTML preview) — ✅ CONFIRMED

**File:** `Computer-Club/admin/messages.html`

Three independent layers were re-verified:

1. **Markdown view** — the body is HTML-escaped *first* (`escMD`), so any raw HTML in a
   visitor message renders as inert text. Test: `renderMarkdown('<img src=x onerror=alert(1)>')`
   contains no unescaped `<img` tag (`EXIT=0`). Only http(s)/mailto/tel links pass.
2. **Allow-list sanitizer** — all attributes are stripped; only a validated `href`
   (`https?:|mailto:` — entity-decoded first so `java&#115;cript:` cannot slip through)
   on `<a>`, and an http(s)-only `src` on `<img>` survive. `<script>/<style>/<iframe>/…`
   tags and their *content* are dropped. Test: `sanitizeHtml('<p onclick="x">t</p><iframe srcdoc=y></iframe>')`
   → exactly `<p>t</p>` (`EXIT=0`).
3. **Sandboxed iframe** — the sanitized result is rendered inside
   `sandbox="allow-popups allow-popups-to-escape-sandbox"` — **no `allow-scripts`, no
   same-origin** — so even a hypothetical sanitizer miss cannot run script, touch the
   admin session, or read page data. The preview document is attached as an
   `iframe.srcdoc` *property*, never assembled into an attacker-controllable HTML
   attribute string.

**Escaping of surrounding UI** (`subject`, name, e-mail, dates) unchanged and intact via
the page's `esc()` — no new injection sinks were introduced. The preview toggle uses
numeric message IDs only.

## 3. Admin boot-resilience changes — ✅ CONFIRMED, no security regression

**Files:** `admin/assets/admin.js`, `admin/dashboard.html`, `admin/assets/admin-pwa.js`, `admin/admin-sw.js`

| Change | Security review |
|---|---|
| `api()` 15 s timeout + single auto-retry | Retries are restricted to idempotent **GET** requests; mutating POST/DELETE/PATCH requests are never replayed. 401 handling unchanged (session-expiry redirect preserved on the first attempt). No new trust surface. |
| Watchdog banner (`admin-pwa.js`) | Text and buttons are **static strings only** — no user input is interpolated, so it cannot become an injection sink. *Fix & reload* only unregisters this admin's SW and clears caches (cache names are version-scoped, so wiping is always safe). |
| `offlineHint(url)` (`admin-sw.js`) | Interpolates `url.pathname` into HTML. Verified the URL parser cannot emit raw `<`, `>`, `"` in a pathname (they arrive percent-encoded), so the hint cannot be XSS'd into service-worker context. Status stays `503` with `Cache-Control: no-store`. |
| SW caches | `/api/*` remains **never cached** and never intercepted — session traffic is unchanged. Cache names still rotate per `VERSION`, preventing stale-mix executions. |
| Version bump `admin.js?v=20261013a` | Forced re-validation defeats stale-asset mixes that previously caused inconsistent script/CSS combinations across all 12 admin pages (confirmed: exactly one version string in use, no stragglers). |
| `dashboard.html` `.catch(bootFailed)` | Replaces the previous behavior that injected `err.message` into a full `innerHTML` wipe; `bootFailed()` escapes (`esc()`) the message and adds no privilege. |

## 4. Items intentionally NOT changed (unchanged posture)

- Rate limiting, bot trap, and push-notification redaction rules from the
  2026-10-10 audit are untouched and remain in force.
- No new endpoints, no new permissions, no changes to `contact_messages` storage
  beyond rejecting content earlier.

## 5. Residual limitations

1. **No live-deployed end-to-end test** — verifications ran against extracted code
   (Node `vm` harnesses) plus syntax checks; a deployed smoke test of one real contact
   submission and one sandboxed preview is recommended during the next release.
2. The injection blocklist is deliberately minimal; a future Hardening ticket could
   whitelist-tags-only (`<b>,<strong>,<em>,<u>,<code>,<pre>,<a>,<br>,<hr>,<ul>,<ol>,<li>`)
   to make the server accept even less. Not urgent given the three-layer client
   rendering described in §2.

## 6. Verdict

| Area | Status |
|---|---|
| Contact-form injection guard | ✅ Confirmed (16/16 patterns blocked, correctly placed, 0 false positives) |
| Messages inbox markdown/HTML rendering | ✅ Confirmed (escape-first + allow-list sanitizer + scriptless sandbox) |
| Admin boot resilience changes | ✅ Confirmed, no security regression introduced |
| No-CSRF / session behavior | ✅ Unchanged (no new endpoints or auth paths) |

**Historical verdict for 2026-10-13: PASS.** This report captures the reviewed changes and posture on that date, not a current open-findings list. For current repository findings, deployment caveats, and operational actions, use `SECURITY-AUDIT-COMBINED.md` §§5 and 31.
