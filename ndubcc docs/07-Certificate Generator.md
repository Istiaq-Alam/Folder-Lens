# Event Certificate Generator

Admin-only tool that turns an event's uploaded certificate design (PDF) into a
personalized certificate per participant. Integrated with the existing NDUBCC
admin panel, D1 database, R2 storage, event RSVP/check-in data and role system.

**Page:** `/admin/certificate.html` (thin shell — the feature code lives here in
`/admin/certificate/`, per the keep-code-isolated rule).

![Admin Certificate Generator with certificate template and participant controls](screenshots/09-Certificate-generator.png)

### Example certificate designs

These sample designs show the source PDFs the tool personalizes. In use, the
recipient's name is placed on the design and a separate PDF is generated for
each selected RSVP participant.

![CSE FEST 2026 IUPC certificate design](screenshots/certificate-design-cse-fest.png)

![Seminar participation certificate design](screenshots/certificate-design-seminar.png)

---

## 1. Architecture

```
Browser (admin/certificate.html + certificate/certificate.js)
  ├─ PDF.js (vendor/pdfjs.min.js)      → renders the template page into <canvas>
  ├─ draggable HTML name layer         → positioned in PDF POINTS (see §7)
  ├─ Google Fonts search               → /api/admin/certificate/fonts  (server proxy)
  ├─ font @font-face loading           → /api/admin/certificate/fontcss  (same-origin CSS)
  ├─ pdf-lib + fontkit (vendor/)       → draws the name on the ORIGINAL PDF (vector kept)
  └─ per-certificate upload            → POST /api/admin/certificate/certificates/<id>/upload
Cloudflare Pages Function (functions/api/[[path]].js)
  ├─ D1  → certificate_templates (config), certificates (generated rows) — metadata only
  ├─ R2  → template + generated PDF binaries (binding MEDIA, bucket ndubcc-media)
  └─ auth → requireAuth + execGate (executives blocked on every certificate route)
```

Generation happens **in the browser** (pdf-lib), not on the Worker: the Worker
runtime has no Node APIs and pdf-lib is pure JS, so this gives real vector PDFs
without rasterizing, keeps batch sizes free of Worker CPU limits, and uploads
each finished PDF to R2 through an authorized route. The template + font bytes
are fetched once per batch (requirement #69).

## 2. Folder structure

```
admin/
├── certificate.html              ← page shell (admin sidebar "Certificate")
└── certificate/
    ├── certificate.js            ← all editor/generation logic
    └── vendor/                   ← vendored, license-preserved libraries
        ├── pdfjs.min.js          ← PDF.js 3.11.174 (Apache-2.0, Mozilla)
        ├── pdf.worker.min.js     ← PDF.js worker (loaded by the library, not the page)
        ├── pdf-lib.min.js        ← pdf-lib 1.17.1 (MIT)
        └── pdf-lib.fontkit.min.js← @pdf-lib/fontkit 1.1.1 (MIT) — custom-font embedding
```

The historical `CERTIFICATE_IMPLEMENTATION_REPORT.md` has been consolidated
into this guide. Its implementation inventory, security controls and dated
verification record are retained below; the old standalone copy is not part of
the current documentation set.

The admin-local `certificate/README.md` is supplemental developer material;
it is intentionally not a PDF source because the PDF includes Markdown only
from `docs/` plus the repository-root `README.md`.

## 3. R2 object structure

```
certificates/
├── templates/<event-id>/certificate-template.pdf      ← one design per event
└── generated/<event-id>/<Safe-Name>-c<cert-id>.pdf    ← one per recipient
```

- Template replacement deletes the old object; regeneration reuses the SAME
  generated key (no orphan duplicates).
- Every R2 read/write/delete is scoped by the D1 row of the authenticated
  event/certificate — no client-supplied keys are ever trusted.

## 4. D1 tables

Added by `migrations/2026-10-01-certificate-generator.sql` (also auto-created
by the API's schema self-heal, so the feature works before formal migration):

- **certificate_templates** — one row per event (`UNIQUE(event_id)`):
  `template_name`, `r2_key`, `page_width`, `page_height`, `orientation`,
  `field_config_json` (the name-layer config), `name_default` (the name text pinned to the template), timestamps.
- **certificates** — one row per generated certificate: `event_id`, `rsvp_id`,
  `recipient_name`, `r2_key`, `status ('generating'|'ready'|'failed')`,
  `last_error`, timestamps. The `2026-10-02-certificate-mail-status.sql`
  migration adds `mail_status`, `mail_sent_at`, `mail_sent_by` and `mail_error`;
  API schema self-heal adds them when needed.

No PDF/font binaries are ever stored in D1.

The original implementation report has been merged into this guide; the
implementation inventory and historical verification record below retain its
substantive details without repeating the complete report.

### Implementation inventory (from the original report)

- Admin-only Certificate page follows the shared admin shell, themes and
  onboarding system; `guardExecPage` and server `execGate` protect executive
  access at both UI and API layers.
- The event selector and participant list reuse RSVP and check-in records;
  no separate participant or eligibility table is introduced.
- Upload checks the PDF extension, file signature and 10 MB limit, then
  rejects multi-page templates. R2 holds the template and generated PDFs;
  D1 stores only metadata/configuration. Names are sanitized for object keys.
- The editor uses PDF.js 3.11.174 and real page dimensions, with draggable and
  keyboard-nudgeable name placement. Styling includes family, size, weight,
  alignment, tracking, rotation, color, width and auto-fit.
- Google Fonts are searched through the official public catalog proxy; the
  same-origin font proxy only allows `fonts.gstatic.com`. Custom fonts are
  session-scoped and capped at 5 MB. Licenses are surfaced in the font picker.
- Batch PDF generation runs in the browser with pdf-lib 1.17.1 and fontkit
  1.1.1; each participant has isolated failure handling and progress reporting.
  Re-generation reuses its D1 row/R2 key. Ready files can be downloaded
  individually or merged into one multi-page PDF in the browser.
- Ready certificates can also be emailed individually or in a checked-in-only /
  all-eligible batch. The RSVP-bound email address is resolved server-side;
  each PDF is attached, per-certificate sent/failed status is shown, and a
  failed send can be retried. This requires the existing Gmail connection.
- Mail status adds `mail_status`, `mail_sent_at`, `mail_sent_by` and
  `mail_error` columns through the 2 October migration or API schema self-heal.
  Certificate actions use the `certificates.manage` permission, and the
  participant list is restricted to the selected event.
- Each individual or batch email attachment is capped at 10 MB; batch sends
  run sequentially with a four-second pause to stay below Gmail rate limits.
- Template deletion requires password confirmation and offers a choice to
  delete generated files too; individual generated certificates can also be
  deleted. Security-relevant actions are audited.

### Historical implementation verification record

The original 1 October 2026 implementation report recorded syntax checks for
`functions/api/[[path]].js`, `admin/admin.js` and
`admin/certificate/certificate.js`, and reviewed route ordering and shared
coordinate calculations. It also noted that live end-to-end upload → edit →
save → generate → download → delete still required a running Pages environment
with D1/R2 and an authenticated admin session. Those are historical checks,
not a fresh run of the current project.

The original report contained conflicting font notes: its Font system paragraph
incorrectly said `subset: true`, while its PDF system and current generator code
require `subset: false`. The latter is authoritative. It also described
individual downloads as available, while the current UI merges ready PDFs into
one multi-page PDF; no ZIP exporter exists.

## 5. Font integration

- **Built-in PDF base-14** (Helvetica / Times-Roman / Courier + bold): always
  available, no download, Unicode limited to Latin-1 by the PDF spec.
- **Google Fonts** — primary online source:
  - `GET /api/admin/certificate/fonts?q=` proxies the public
    `fonts.google.com/metadata/fonts` catalog (edge-cached 24 h).
  - `GET /api/admin/certificate/fontcss?family=&w=` proxies the CSS2 endpoint
    with an old browser User-Agent so Google serves **TTF** (pdf-lib can embed
    TTF/OTF, not WOFF2) and rewrites URLs to same-origin
    `/api/admin/certificate/fontfile?u=...`.
  - `GET /api/admin/certificate/fontfile?u=` streams **only**
    `https://fonts.gstatic.com/*` files (SSRF-whitelisted) and edge-caches
    them for a year — the same URL is reused by preview and generation, so
    the final PDF has a deterministic font source (requirement #23).
  - License is displayed per font (SIL OFL for the Google Fonts catalog).
- **Custom fonts** — admin uploads TTF/OTF/WOFF/WOFF2 (≤5 MB); loaded via the
  FontFace API for the preview and embedded in full (NOT subsetted) into
  generated PDFs. A provider abstraction point (`source: builtin|google|custom`)
  is kept in the font objects so future sources can be added without UI changes.

## 6. PDF generation library

- Preview: **PDF.js** renders page 1 of the untouched template.
- Output: **pdf-lib** loads the original template bytes and draws the name
  layer on top — vector graphics, logos and text of the design are preserved
  (requirement #56). `@pdf-lib/fontkit` enables custom TTF embedding.
  **Subsetting must stay OFF** (`embedFont(bytes, { subset: false })`): the
  fontkit subsetter produces corrupt TTFs for many Google fonts, which renders
  the drawn name INVISIBLE in PDF viewers. Full embedding costs ~200 KB per
  certificate — chosen deliberately over broken output.
- Multi-page PDFs: rejected at upload (server-side page-object scan) and
  warned in the editor (requirement #12).

## 7. Template positioning system

All coordinates live in **PDF points** (1/72"), independent of browser zoom,
screen size and devicePixelRatio:

- `x` = anchor X from the page's left edge. `alignment` decides which part of
  the text sits at the anchor (left edge / center / right edge).
- `y` = vertical **center** of the text measured from the page's **top**
  (browser-like). `computeLayout()` — shared by the preview AND the generator —
  converts once to PDF's bottom-left origin: `pdfY = pageHeight − y`.
- Rotation pivots around the text's center; letter-spacing is emulated
  identically in both places (per-character advance sum, no kerning), so the
  preview matches the final PDF (requirement #55).
- Auto-fit picks the largest font size (0.5 pt steps) that fits the box width.

Saved config example (`field_config_json`):

```json
{ "name": {
    "x": 561.26, "y": 396.85, "width": 500,
    "fontFamily": "Great Vibes", "fontSource": "google", "fontUrl": "",
    "fontWeight": 400, "fontSize": 42, "color": "#000000",
    "alignment": "center", "letterSpacing": 0, "rotation": 0, "autoFit": true },
  "name_default": "Aya Mohammad" } }
```

## 8. Batch generation flow

1. Admin uploads an event template, drags the name onto it, picks the font and
   sizes the text, saves the template (position + font + text are stored).
2. Font bytes + template bytes fetched once.
3. Per participant: `POST .../generate` (registers/reuses the D1 row) → pdf-lib
   draws the name → `POST .../certificates/<id>/upload` (R2 + status `ready`).
4. Progress bar updates per certificate; individual failures are recorded and
   the batch continues (requirement #31).
5. Summary lists failures with reasons; successful certificates are downloaded
   individually (`GET .../certificates/<id>/pdf`) or merged into one multi-page
   PDF in the browser. ZIP download remains out of scope for v1.

## 9. Deleting old certificate files

- **Delete Template** button → password-confirmed modal (same SEC-020 rule as
  RSVP purges) with an explicit "also delete generated certificates" choice.
  Deletes real R2 objects + D1 rows, scoped strictly to the event.
- Per-participant delete buttons remove a single generated certificate.
- Template replacement and regeneration clean up the previous R2 object.

## 10. Environment variables

None required. The Google Fonts integration needs **no API key** (public
catalog + CSS2 endpoints). No secrets are exposed to the frontend; everything
font-related is fetched through authenticated same-origin routes.

## 11. Known limitations (v1)

- Single-page templates only (validated; clear error otherwise).
- No server-side batch jobs — generation runs in the admin's browser tab
  (closing it cancels the run; already-finished certificates are safe).
- ZIP download is not available. Ready certificates can instead be merged into
  one multi-page PDF in the browser.
- Letter-spacing is emulated per character (no kerning pairs) — acceptable for
  names; rotation + tracking combined match between preview and output.
- Google Fonts vary in weight support; unavailable weights fall back to the
  closest loaded weight (a toast warns when the exact weight is missing).
- Only the Full Name dynamic field exists; the config schema is a `name`
  object inside `field_config_json`, so future fields (QR, member id, …) can
  be added alongside it without a migration.

## 12. Troubleshooting generation failures

| Symptom | Cause / fix |
| --- | --- |
| "Font file could not be downloaded" | The Google Fonts proxy could not reach gstatic — retry; check Worker egress. |
| Glyphs missing / boxes in output | The selected font lacks those characters (e.g. Bangla in a Latin font) — pick a font with the required subset (e.g. Noto Sans Bengali). |
| Name invisible in the generated PDF | Do NOT re-enable `subset: true` in `embedFont` — the fontkit subsetter corrupts Google font TTFs (see §6). Regenerate after any vendor-library upgrade. |
| "This certificate template contains multiple pages" | Upload a single-page design (requirement #12). |
| Certificate stuck "Incomplete" | A previous run failed mid-batch — press Generate again for that participant (regeneration reuses the row; no duplicates). |
| Position looks right in preview but off in the PDF | Verify the template wasn't replaced after saving (page-size change re-centers the name). |

## 13. Implementation file map and security details

The implementation consists of the page shell, isolated client editor, shared
Pages API routes, two incremental migrations, and vendored PDF libraries. The
security controls below summarize the original implementation report and are
kept with the current user guide to avoid a separate duplicate manual.

### Security controls

- Every certificate endpoint requires an authenticated session and passes
  through the deny-by-default Executive gate; the page itself is admin-only.
- Destructive template and event-wide certificate deletion require the
  administrator's own password, with rate limiting and audit logging.
- Upload validation occurs server-side: file type/signature, 10 MB limit and
  single-page template check. Generated PDFs are revalidated on upload; all
  R2 keys are built from event/certificate ids and sanitized names.
- Font proxy requests are restricted to `fonts.gstatic.com`; names are
  HTML-escaped, Unicode names remain inside the PDF content, and sensitive
  values are not written to the security log.
- Upload, save, generate, delete and mail actions write security audit events.

### Historical file inventory

| Implementation file | Purpose recorded in the original report |
| --- | --- |
| `Computer-Club/admin/certificate.html` | Page shell, relocated to the admin root |
| `Computer-Club/admin/certificate/certificate.js` | Editor and batch generation logic |
| `Computer-Club/admin/admin.js` | Sidebar entry, executive guard and tour integration |
| `Computer-Club/functions/api/[[path]].js` | Certificate schema and authenticated API routes |
| `Computer-Club/admin/certificate/vendor/` | PDF.js 3.11.174, pdf-lib 1.17.1 and fontkit 1.1.1 |
| `Computer-Club/migrations/2026-10-01-certificate-generator.sql` | Template and generated-certificate metadata tables |
| `Computer-Club/migrations/2026-10-02-certificate-mail-status.sql` | Email delivery status fields |

No environment variables or Google Fonts API key are required. Feature
binaries and runtime libraries are served from the project; Google Fonts access
uses public catalog/font endpoints through authenticated same-origin routes.

## 14. Verification boundary and limitations

The original implementation report's checks and live-infrastructure caveat
are summarized in §4. They are historical, not fresh verification of current
project code. End-to-end operation still needs Pages with D1/R2 and an
authenticated admin session.

Current feature limitations: source templates must be single-page; generation
runs in the browser tab (closing it stops the batch, while completed PDFs stay
safe); ZIP export is not available; letter-spacing has no kerning pairs; Google
font weight coverage varies; only the full name is a dynamic field; and anon-Latin name may fall back to an id-based filename, though the name is still
rendered in the PDF.




