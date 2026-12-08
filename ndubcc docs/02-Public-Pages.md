# Public Content Pages & Admin Personalization

> Added during the October 2026 documentation audit. These features exist in the
> deployed site but had no description anywhere in `docs/` — this guide fills
> that gap. Everything matches the code as shipped in this edition.

The admin-facing workflows (membership, RSVP, check-in, certificates, …) are
covered by [`PROJECT_WORKFLOW_ADMIN_MANUAL.md`](PROJECT_WORKFLOW_ADMIN_MANUAL.md)
and the specialist guides. This file documents the remaining public
"content" pages plus two personalization admin screens that were easy to
overlook.

---

## 1. Club Gallery — `/pages/gallery.html`

The main photo gallery. It renders a **grid of album cards** (cover image +
photo count), and clicking an album opens it in-page with a **"All Albums"**
back button; the fullscreen slideshow/slider is injected by
`assets/js/main.js` (`NDUBCCGallery`).

Albums come from **two sources**, merged newest-first, dynamic albums above
static ones:

![Club Gallery album grid — event albums and legacy static albums side by side](screenshots/pg-01-gallery-album-grid.png)

| Source | Where the photos live | Managed from |
|---|---|---|
| **Event albums (dynamic)** | D1 `event_gallery` rows pointing at R2 image keys | Admin dashboard — upload photos to an event's gallery (see the Events section of the admin manual). These match public events by slug |
| **Legacy static albums** | Plain files in the repo under `/programs` and `/assets` | Edit repo folders + re-run the manifest script (below) |

### Maintenance notes

- The static album list is **auto-generated**: `assets/js/gallery-manifest.js`
  says *"DO NOT EDIT"* at the top. To add/remove photos in a static album,
  copy them into the album folder and re-run
  `node scripts/build-gallery-manifest.mjs`, then commit & deploy — **no HTML
  edits needed**. Album titles/categories/dates live in the `ALBUMS` list
  inside that script.
- Static albums need **no D1/R2**, so they always render — even when the API
  is unreachable, the gallery page still shows them (the event albums fail
  silently).
- Filenames with spaces (e.g. `picn 1.webp`) are safe: the page encodes each
  path with `encodeURI`.
- Both `/pages/gallery.html` and `/pages/gallery24.html` are in `sitemap.xml`.

---

## 2. Club Gallery 2024 — `/pages/gallery24.html`

A **standalone static archive** of the 2024 season albums at
`https://ndubcc.pages.dev/gallery-2024`. Same look-and-feel as the main
gallery (shared CSS/JS), but its content is entirely static in the HTML —
no D1/R2 involvement. Keep it as a frozen year snapshot; new seasons go into
the dynamic/main gallery instead of this page.

![Club Gallery 2024 archive — static album page at /gallery-2024](screenshots/pg-02-gallery-2024-archive.png)

---

## 3. Club Activities — `/pages/activities.html`

A **curated record wall** of club activities at
`https://ndubcc.pages.dev/pages/activities`. Each activity is a static card
(cover photo, emoji title, description, date) that links to the matching
**program page** under `/programs/…` (seminars, activities, picnic, CSE FEST).

To feature a new activity on the homepage gallery of records, edit the cards
in `Computer-Club/pages/activities.html` — copy an existing
`<div class="col-lg-4 col-md-6">…</div>` block, swap the image, text, date and
link. There is no database behind this page by design (it also always
renders offline).

![Club Activities — curated record cards linking to program pages](screenshots/pg-03-activities-records.png)

---

## 4. Full public-page screenshot tour (October 2026)

Every public page of the site, captured at 1440×900 from the live
`https://ndubcc.pages.dev`. Use these as the visual reference for what each
page looks like; content under the images is live (events, highlights,
committee) and changes with the database.

### Main pages

![Home — hero, club intro, featured programs and stats](screenshots/pg-07-home.png)

![About — mission, history and club story](screenshots/pg-08-about.png)

![Events — public event list driven by D1](screenshots/pg-09-events.png)

![Event detail — banner, description, gallery, RSVP booking](screenshots/pg-10-event-detail.png)

![Highlights — markdown posts with popup visibility control](screenshots/pg-11-highlights.png)

![Committee — current executive committee grid (API-driven)](screenshots/pg-12-committee.png)

![Join Now — membership application form with PDF, photo and signature uploads](screenshots/pg-13-joinnow.png)

![Registration — event session registration page](screenshots/pg-14-registration.png)

![Contact — message form that lands in Admin → Messages with push notification](screenshots/pg-15-contact.png)

![ID-card verification — public card check page (any /verify/<token>)](screenshots/pg-16-id-verify.png)

![Offline — branded service-worker fallback page](screenshots/pg-17-offline.png)

![404 — branded not-found page](screenshots/pg-18-404.png)

### CSE FEST 2026 (hub + contest pages)

![CSE FEST 2026 hub — program index page](screenshots/pg-19-cse-fest-hub.png)

![Fest Starting — inauguration program page](screenshots/pg-20-fest-starting.png)

![IUPC — intra-university programming contest page](screenshots/pg-21-fest-iupc.png)

![STEM Olympiad — contest program page](screenshots/pg-22-fest-stem-olympiad.png)

![Photography Contest — fest program page](screenshots/pg-23-fest-photography.png)

![eFootball — gaming contest program page](screenshots/pg-24-fest-efootball.png)

![NFS — gaming contest program page](screenshots/pg-25-fest-nfs.png)

### Seminar pages

![Cyber Security Seminar — program page](screenshots/pg-26-seminar-cyber-security.png)

![Think Like a Coder — competitive-programming intro seminar page](screenshots/pg-27-seminar-think-like-a-coder.png)

![Careers in Web Development — seminar program page](screenshots/pg-28-seminar-web-dev.png)

![Complex Engineering Problems — seminar program page](screenshots/pg-29-seminar-complex-eng-problems.png)

![Programming Language — seminar program page](screenshots/pg-30-seminar-programming-language.png)

### Activities & picnic

![Crack The Code — programming contest activity page](screenshots/pg-31-activity-crack-the-code.png)

![Competitive Programming Class — recurring class activity page](screenshots/pg-32-activity-cp-class.png)

![Picnic 2025 — club picnic program page](screenshots/pg-33-picnic-25.png)

> These static program pages are hand-maintained HTML under
> `Computer-Club/programs/…` — they survive offline and are listed in
> `sitemap.xml`; the *dynamic* event pages at `/events/<slug>` come from D1
> via the Events manager instead.

---

## 5. Event Calendar & Subscribe-to-Calendar — `events.html` + `event.html`

> Added 18 October 2026. Purely additive: the events page renders **exactly as
> before** until a visitor toggles the calendar on.

### Calendar view

Two buttons join the category quick-link row on the public Events page:

- **📅 Calendar view** — reveals a month-grid view (⟨/⟩ move between months,
  `today` is ringed). Posted (D1) events with an `event_date` render as
  **colored all-day chips** (color = event category) that open the event page
  on click. Chips are capped at 3 per cell with a `+N more` marker.
- **🔔 Subscribe to events** — opens the popover below: copy the feed URL (or
  download the whole feed as a `.ics` file) and paste it into Google Calendar,
  Apple Calendar or Outlook. From then on **every published event appears and
  refreshes automatically in the member's own calendar app** — apps poll the
  feed up to once per day; reminders are the calendar app's own.

![Events page — Calendar view toggled on, chips colored by category](screenshots/pg-34-events-calendar-view.svg)

![Subscribe popover — reusable feed URL with copy/download](screenshots/pg-35-events-subscribe-popover.svg)

### Add-to-Calendar on event pages

Between the event body and the footer sits a small bar (only shown after the
event loads successfully): **Add to my calendar** downloads a one-event
`.ics` file for **this** event; **Subscribe to all events** points at the
same reusable feed.

### The two public feed endpoints

| Endpoint | Audience | Content |
|---|---|---|
| `GET /api/public/events/calendar.ics` | Everyone (anonymous) | All events with a date from the last 60 days onward (≤ 500) — the **subscribe** feed |
| `GET /api/public/events/<slug>/calendar.ics` | Everyone (anonymous) | One event, by **slug** or `NDUBCC-EVT-####` Event-ID |

Both are served as `text/calendar; charset=utf-8` with CDN caching
(`Cache-Control: public, max-age=1800`) — no auth, no cookies (calendar apps
can't authenticate), and read-only over the exact data events.html already
shows publicly. Events carry only a **date** in D1, so every event is emitted
as an **all-day** `VEVENT`; the `UID` is derived from the event slug and
therefore **stable across edits**, which is what lets calendar apps update an
entry instead of duplicating it.

### Behavior notes & limitations

- Deleting an event makes it disappear from the feed (the club has no
  "cancelled" event state in D1); some calendar apps keep a copy of entries
  they've already pulled — a genuinely cancelled event should be removed from
  the Events manager a few days ahead, since subscriber apps refresh up to
  once a day.
- The grid shows the **posted (D1) events**; the legacy static program pages
  under `/programs/**` carry no real dates and are intentionally not in the
  grid (the subscribe feed covers D1 events too).
- Mobile: category row + toggles wrap naturally, calendar cells shrink on the
  small-screen breakpoint — every element respects the existing page design
  system and never touches existing styles.

## 6. Admin Themes — `/admin/themes.html`

The admin personalization screen ("**Themes**" in the sidebar):

- A grid of skin cards, each showing the theme's own screenshot from
  `/admin/assets/themes/screens/<id>.png` (e.g. `nebula.png`); dropping a newer
  PNG at that path replaces the preview with no code change. The swatch mock
  painted from the theme's tokens stays underneath as the fallback when a
  screenshot is missing. Skins are plain CSS files at
  `/admin/assets/themes/<id>.css`.
- **Premium skins** are flagged `premium: true` in the `NDUBSkins` registry
  (`assets/admin.js`) — the Club-Logo and Vertex One branded skins plus the six
  2026 showcase designs (Liquid Glass, Neumorphism, Hyperrealism, Brutalism,
  Bento Grid, 3D Interfaces). The picker badges them "Premium" with a gold chip
  and lists them first; everything else keeps its previous order.
- Actions per card: preview screenshot, apply-on-click; the active card gets a
  check badge and brand-tinted border.
- **Personal per browser only** — stored in `localStorage`
  (`ndubcc-admin-theme` for light/dark, `ndubcc-admin-skin` for the skin) and
  never affects other admins or the public website.
- Light/dark mode is applied **before first paint** on every admin page via a
  small inline script (no white flash), and follows the OS preference until
  the admin chooses explicitly.
- Dark-only and light-only skins set the mode for you; a small dot row on each
  card shows which modes a skin supports.

### Theme catalogue

The picker includes the built-in Default appearance plus 28 custom skins (29
choices total). ⭐ marks the Premium skins, which the picker lists first. The
catalogue below records each skin's style and supported mode; custom skins are
the CSS files in `/admin/assets/themes/`.

| Theme | Style | Dark/Light | Stylesheet |
|---|---|---|---|
| **Default** | Default current theme | 🌙/☀️ Both | Built-in |
| **Nebula** | Futuristic, deep-space, elegant | 🌙 Dark | `nebula.css` |
| **Aurora** | Vibrant gradients, modern | 🌙/☀️ Both | `aurora.css` |
| **Obsidian** | Premium, minimal, high-contrast | 🌙 Dark | `obsidian.css` |
| **Lumina** | Clean, bright, professional | ☀️ Light | `lumina.css` |
| **CyberCore** | Tech/cybersecurity aesthetic | 🌙 Dark | `cybercore.css` |
| **Nova** | Modern, energetic, clean | 🌙/☀️ Both | `nova.css` |
| **Vertex** | Sharp, professional, geometric | 🌙/☀️ Both | `vertex.css` |
| **Quantum** | Futuristic developer/AI aesthetic | 🌙 Dark | `quantum.css` |
| **Nimbus** | Soft, clean, cloud-inspired | ☀️ Light | `nimbus.css` |
| **Spectra** | Colorful, dynamic, modern | 🌙/☀️ Both | `spectra.css` |
| **Eclipse** | Sophisticated dark interface | 🌙 Dark | `eclipse.css` |
| **Solara** | Warm, bright, elegant | ☀️ Light | `solara.css` |
| **Monolith** | Minimal, strong, professional | 🌙 Dark | `monolith.css` |
| **Prism** | Colorful glassmorphism | 🌙/☀️ Both | `prism.css` |
| **Pulse** | Energetic dashboard with subtle animations | 🌙/☀️ Both | `pulse.css` |
| **Matrix** | Hacker/terminal-inspired | 🌙 Dark | `matrix.css` |
| **Zenith** | Premium, clean, executive | 🌙/☀️ Both | `zenith.css` |
| **Fusion** | Blended colors + modern UI | 🌙/☀️ Both | `fusion.css` |
| **Titan** | Bold, powerful administrative UI | 🌙 Dark | `titan.css` |
| ⭐ **Club-Logo** | NDUBCC club logo palette · orange & charcoal | 🌙/☀️ Both | `clublogo.css` |
| **NDUB-Logo** | NDUB university logo · sky blue & amber | 🌙/☀️ Both | `ndublogo.css` |
| ⭐ **Vertex One** | Corporate + technical | 🌙/☀️ Both | `vertexone.css` |
| ⭐ **Liquid Glass** | iOS-style frosted glass · capsule controls, floating nav | 🌙/☀️ Both | `liquidglass.css` |
| ⭐ **Neumorphism** | Soft extruded UI · lavender field, dual-shadow depth | 🌙/☀️ Both | `neumorph.css` |
| ⭐ **Hyperrealism** | Photographic depth · grain, chrome and vignette | 🌙 Dark | `hyperreal.css` |
| ⭐ **Brutalism** | Concrete & ink · hard edges, zero radius, monospace | ☀️ Light | `brutalist.css` |
| ⭐ **Bento Grid** | Modular tiles · teal glow, violet accent tiles | 🌙 Dark | `bento.css` |
| ⭐ **3D Interfaces** | Volumetric depth · blue to purple, perspective hover | 🌙 Dark | `threed.css` |

All skins drive the same components from one token set (`--radius-card`,
`--border-width`, `--shadow-card`, `--hover-lift`, `--motion-ease`, …), so the
button anatomy, table glass (`--table-alpha` / `--table-blur`), profile-image
shape (`--avatar-shape`) and page texture (`--page-texture`) follow the active
skin without per-theme page CSS. On phones the skins drop their expensive
effects (fixed page texture, backdrop blur behind scrolling panels) so scrolling
stays at 60 fps; the pinned topbar keeps its frost.

Skins can also paint a **photographed page field**: the theme sets
`--field-photo` (a scrim gradient plus a JPG) and the shared `body` background
in `admin.css` places it under the skin's pattern and glows. The source art lives
in `assets/themes/background/`, each with a 1600 px desktop copy and a 760 px
portrait phone copy (`<art>-1600.jpg` / `<art>-phone.jpg`). Liquid Glass,
Brutalism, Bento Grid, Hyperrealism, 3D Interfaces, Matrix, Neumorphism,
Vertex One and Club-Logo use their own art; the rest of the catalogue falls back
to the flat token field.

![Admin Themes skin grid with mini dashboard previews](screenshots/pg-05-admin-themes.png)

## 7. Admin My Account — `/admin/account.html`

"**My Account**" in the sidebar is the signed-in admin's personal settings:

- **Change own password** (see the account-safety rules in
  [`PROJECT_WORKFLOW_ADMIN_MANUAL.md`](PROJECT_WORKFLOW_ADMIN_MANUAL.md) §4.3).
- **Email settings** — visible to **Super Admin** accounts only. Admin email
  is discovered on each user's `ndubcc_email_settings` keys; the
  [Gmail OAuth setup guide](10-NDUBCC_Gmail_API_Google_OAuth_Setup.md) describes
  the underlying pairing.
- Account admins activate their own access through the login page flows
  (`New Admin?` / passwordless reset); this page is where they manage  the password afterwards.

![Admin My Account — own password change and Super Admin email settings](screenshots/pg-06-my-account.png)

---

## Related files (quick reference)

| Path | Purpose |
|---|---|
| `Computer-Club/pages/gallery.html` | Main gallery (dynamic + static albums) |
| `Computer-Club/pages/gallery24.html` | Static 2024 archive |
| `Computer-Club/pages/activities.html` | Curated activity record cards |
| `Computer-Club/pages/p-committee.html` | Previous-committee page shell (content slot empty) |
| `Computer-Club/assets/js/gallery-manifest.js` | Auto-generated static album manifest |
| `Computer-Club/scripts/build-gallery-manifest.mjs` | Regenerates the manifest |
| `Computer-Club/admin/themes.html` | Admin skin picker |
| `Computer-Club/admin/account.html` | My Account (password, email settings) |
| `Computer-Club/events.html` | Public events list + calendar view + subscribe feed |
| `Computer-Club/event.html` | Event detail page incl. add-to-calendar bar |
| `Computer-Club/functions/lib/ics.js` | iCalendar feed builder (all-day events) |
| `Computer-Club/sitemap.xml` | Lists all four public pages above |
