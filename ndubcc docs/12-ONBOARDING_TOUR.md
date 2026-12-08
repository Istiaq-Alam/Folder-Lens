# Admin Panel — Onboarding Tour

A built-in, role-aware guided tour for every page of the admin dashboard.
No external libraries, no network calls — the whole engine lives in
`Computer-Club/admin/admin.js` as the `NDUBTour` module (~350 lines).

```
admin/admin.js            NDUBTour engine + per-page scripts (the only file)
```

## What the user sees

| Moment | What happens |
|---|---|
| First visit to a page | A small **welcome modal** ("Welcome to NDUBCC Admin") offers the tour — *Start tour* or *Not now*. Offered once per page. |
| Any time after | The **(?) button in the topbar** (with a pulsing brand dot) replays the current page's tour. |
| During the tour | A **frosted-glass overlay** spotlights the target: everything else gets a faint tint + soft blur (the target itself stays crisp), with a pulsing brand-colored ring. The **tooltip card** explains the target and **glides** between steps with a spring-easing transform. |
| Ending | *Finish* on the last step shows a toast reminding about the (?) button; *Skip* exits silently. |

Controls: **Next / Back / Skip** buttons, **← / →** keys, **Esc** to skip,
click on the dimmed area to advance. The target auto-scrolls into view.

## Key properties

### Theme adoption (by design, not a toggle)
Every color comes from the active skin's CSS custom properties with safe
fallbacks: `--surface`, `--surface-2`, `--line`, `--ink`, `--ink-2`,
`--muted`, `--brand`, `--brand-text`, `--brand-soft`, `--accent`. There are
**no hardcoded colors** in the tour styles (injected once as
`<style id="ndubTourCss">`), so the tour automatically matches  all 29 theme
choices (the built-in Default appearance plus 28 custom skins) and light/dark
mode.

A `MutationObserver` on `<html>` watches `data-theme` / `data-skin`:
switching skin (or theme) **mid-tour restyles it live** — no restart needed.
`prefers-reduced-motion` disables the pulse/float/glide animations.

### Role awareness
Steps may declare which roles they apply to; the rest are shown to everyone.
The step list for a page = role filter **∩** targets that actually exist in
the DOM. Because role-restricted UI (e.g. the executive's membership table)
never renders its admin-only elements, those steps drop out automatically —
executives simply get a shorter, accurate tour.

| Page | Everyone | Admin + Super Admin only | Super Admin only |
|---|---|---|---|
| Dashboard | stats, sidebar | analytics, recent apps, push | — |
| Membership | tabs, search, batch | export CSV/XLSX | — |
| My Account | password, profile | — | email settings |
| Admin Users | create, roles legend | — | security log |
| Committee / Events / ID Cards | shared steps | management steps | — |

(Executives cannot reach Committee or ID Cards at all — `guardExecPage`
bounces them; those scripts just never run for that role.)

### Progress storage
One localStorage key: **`ndubcc-tour-done`** — a JSON array of page keys
whose welcome offer was shown (`["dashboard","membership"]`). It is per
browser, per device, never sent to the server. Replays from the (?)
button do not touch it.

To see the welcome modal again for a page:

```js
// DevTools console on the page
const s = JSON.parse(localStorage.getItem('ndubcc-tour-done') || '[]');
localStorage.setItem('ndubcc-tour-done', JSON.stringify(s.filter(k => k !== 'membership')));
location.reload();
```

## Per-page scripts (12 pages, 43 steps)

Scripts are declarative — selectors resolve at step time, so the scripts
stay valid while the pages render:

| Page key | Steps spotlight |
|---|---|
| `dashboard` | `#statCards`, `#analyticsRow`, `#recentApps`, `#pushCard`, `#adminSidebar` |
| `committee` | `#committeeFilter`, `#addBtn`, `#genIdBtn` |
| `highlights` | `#addBtn`, `#postGrid` |
| `events` | `#catTabs`, `#addBtn`, `#eventGrid` |
| `membership` | `#statusTabs`, `#memberSearch`, `#groupBatch`, `#exportCsvBtn`, `#exportXlsxBtn`, `#appRows` |
| `bulkidcard` | 7 steps — the full ID-card generator walkthrough (below) |
| `checkin` | `#setupBtn, #eventCards`, `#video, #viewDetail`, `#dRows` |
| `finances` | `#tiles`, `#termSel`, `#budgetPanel`, `#addExpenseBtn`, `#eventMoneyTable`, `#exportBtn` |
| `messages` | `.table-responsive, .card` |
| `account` | `#pwForm`, `#googleLinkInfo:not(.d-none), #accRole`, `#emailSettingsRow…` |
| `users` | `#addBtn`, `#roleLegend`, `#clearSecLogBtn` |
| `themes` | `#skinGrid`, `#themeToggle` (runtime-injected button — resolves fine at tour time) |

### The Finances tour (`finances`, 6 steps)

The Finances page (`/admin/finances.html`) — the treasurer's module. Income
is **derived** from RSVP payment ticks and is never typed in; only spending
is recorded here. Offered on first visit, replayable from the topbar (?)
button:

1. **Money at a glance** (`#tiles`) — the four live tiles: confirmed income,
   pending income (submitted TrxIDs awaiting the paid tick), expenses and
   the net balance, all scoped to the selected term.
2. **Term selector** (`#termSel`) — pick a "Fall 26"-style term or the
   all-terms view; everything on the page follows the selection.
3. **Budgets** (`#budgetPanel`, admins only) — set planned amounts per
   category with "Set budget"; the bars warn amber at ≥ 90 % (⚠) and turn
   red past 100 %.
4. **Record an expense** (`#addExpenseBtn`, admins only) — title, positive
   amount, date (future dates are rejected by the server), category,
   source, optional event and a free-text receipt note.
5. **Event money** (`#eventMoneyTable`) — per-event registrations,
   confirmed/pending income, expenses and net — the door-duty treasurer
   view.
6. **Term report** (`#exportBtn`) — download the Excel `.xlsx` workbook
   (Event Money, Expense and Budget worksheets) for the semester handover.

How to take it: open **Finances** in the sidebar (first visit shows the
"Take the tour?" welcome modal — or press the (?) button in the topbar
anytime), then step with the **→ / ← arrow keys** or the card buttons.
Each step spotlights its control with a gliding card; **Esc** skips.
Executives with read-only `finances.view` see the same tour minus the two
write steps (they're filtered by role automatically).

### The ID-card generator tour (`bulkidcard`, 7 steps)

The ID Cards page gets the most detailed tour because it is the most
technical flow — card geometry, print settings and selection all matter
for a correct print run:

1. **Frame the photo** (`#photoTools`) — drag to reposition, scroll/slider
   to zoom 0.5×–3× inside the fixed orange frame; the photo is never
   auto-cropped. Save persists per member; unsaved edits survive reloads
   and auto-save at print time.
2. **Pick the members** (`#memberList`) — approved members with photo,
   Student ID and Club ID; tick a checkbox to include a card, click the
   row to preview it.
3. **Select all** (`#checkAll`) — one tick includes every member; the
   count on the Print button follows; the selection is remembered across
   reloads.
4. **Print Settings — card size** (`#printSettingsBtn`) — every output
   page **is** the card: exact **CR80 credit-card size 85.6mm × 54mm**,
   zero margin (full bleed). Popup properties: Paper = Credit card,
   Margins = None, Scale = Default, Background graphics = ON, Print area
   = Actual size.
5. **Print Settings — output layout** (`#printSettingsBtn`, second step):
   Single (one PDF per member: front then back) · Interleaved (one merged
   PDF: Front₁ Back₁ Front₂ …) · Grouped (two merged PDFs: all fronts,
   then all backs — for print shops). Remembered per browser.
6. **Print Selected** (`#printSelectedBtn`) — front (page 1) + back
   (page 2) exactly as previewed, with the verification QR and Club ID on
   the back.
7. **The card itself** (`#card`) — front: club header, photo, NAME /
   PROGRAM / NDUBID / CLUBID, moderator signature; back: club rules plus
   the verification QR (revoking a card stops its QR verifying instantly).

The same facts are echoed (shorter) on the Committee page's "Committee ID
cards" step, which opens that page's own generator (portrait CR80, front
+ back).

## Developer guide

### Step schema

```js
{
  target: '#memberSearch',        // CSS selector; comma lists = fallbacks, first match wins
  title: 'Search members',        // card heading
  text:  'Find anyone by…',       // card body (plain text, auto-escaped)
  roles: ['admin', 'super_admin'],// OPTIONAL — omit = every role
  place: 'right',                 // OPTIONAL preferred side: top|bottom|left|right
  onShow: () => { … },            // OPTIONAL — runs before measuring (see below)
}
```

### `onShow` hooks — spotlighting off-canvas / responsive elements

Some targets are not visible until the page is put into a certain state.
The dashboard's sidebar step is the built-in example: below **992px** the
sidebar is an **off-canvas drawer** that only exists on screen while the
hamburger has added `.open`. Its `onShow` opens the drawer (skipping on
desktop or if already open), `render()` then waits out the ~340 ms slide-in
before measuring, and the drawer is restored (closed) when the tour moves
to the next step or stops. Hook errors are swallowed — a broken hook can
never break the tour.

Use `onShow` for any similar case: open a tab/accordion, reveal a hidden
panel, scroll a container — anything the target needs on screen first.

Rules the engine enforces:

- **Target must exist and be visible** (`offsetWidth/Height > 0`). Missing or
  hidden targets are skipped automatically (never a dead tour) — this is how
  role-hidden buttons and inactive views (e.g. check-in's `#video` while the
  list view shows) are handled.
- **Placement falls back** preferred side → bottom → top → right → left,
  clamped to the viewport. On phones the card is `min(340px, 100vw − 24px)`.
- Tooltip position is animated by setting the `--x` / `--y` custom
  properties; the CSS transition does the glide. Scroll/resize re-places
  everything (listeners attached in `begin()`, removed in `stop()`).

### Adding a tour to a new page

1. **Add a script** to `SCRIPTS` in `admin.js`, keyed by the page's
   `initAdminChrome('<key>')` argument (that key is what `mount()` receives):

   ```js
   mypage: [
     { target: '#mainWidget', title: 'Main widget', text: 'What it does.' },
     { target: '#adminOnlyBtn', roles: ['admin', 'super_admin'], text: '…' },
   ],
   ```

2. **Keep targets real.** Each selector must match something the page
   renders. Prefer stable `id`s; use a comma-fallback list for elements a
   role may not see.
3. **Verify** with `node --check admin/admin.js`, then in the browser:
   clear the page key from `ndubcc-tour-done`, reload, take the tour once
   with each role you support. Confirm the spotlight lands on the right
   element at desktop + phone widths.

### Public API

| Call | Purpose |
|---|---|
| `NDUBTour.mount(activePage, user)` | Called by `initAdminChrome()` — injects the styles, adds the (?) button, offers the tour on first visit (700 ms after load). |
| `NDUBTour.start(pageKey, role, { welcome: false })` | Run a page's tour programmatically; `welcome: false` skips the modal. |

## Accessibility

- `role="dialog"` + `aria-modal` tooltip, `aria-label` announces
  "Step N of M: <title>" per step, progress dots are `aria-hidden`.
- Focus moves to the Next button when a tour starts; buttons have visible
  hover/focus styles.
- The overlay uses `z-index: 1900` — above page content, below toasts
  (2000) — and never blocks the highlighted element itself.

## Tuning the overlay (blur / tint)

The frosted-glass dim is one CSS rule inside the `addStyles()` function of
`NDUBTour` in `admin/admin.js` (search for `ndub-tour__mask{`):

```
background:        color-mix(in srgb, var(--ink) 18%, transparent)
backdrop-filter:   blur(3px) saturate(1.05)
```

| Want | Change |
|---|---|
| Darker / lighter dim | the `18%` (0% = pure blur, 100% = solid ink) |
| Stronger / softer frost | `blur(3px)` (keep it small — the 4 mask panels tile edge-to-edge, big values show seams) |
| Color punch on the blur | `saturate(1.05)` (1 = none) |
| Fallback shade on browsers without `backdrop-filter` | nothing needed — the tint alone still dims |

Safari is covered by the duplicated `-webkit-backdrop-filter` on the same
rule.

## Notes

- The tour never talks to the network: no analytics, no API calls, no
  server-side config. Everything is local to `admin.js` + localStorage.
- The welcome modal reuses the shared `showModal()` helper, so it degrades
  gracefully even if the Bootstrap CDN is blocked.
- The (?) help button reuses the `theme-toggle` button styling, so it
  inherits every skin's chrome automatically.
