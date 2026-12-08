---
version: alpha
name: NACOM
description: The design language of Nature Conservation Management (NACOM) — a Bangladeshi environmental NGO site built on white and soft botanical washes, forest-green type and CTAs, a warm orange secondary accent, Myriad Pro display headings over Lato body copy, photo-led full-bleed hero carousels, outlined "eyebrow" section chips, pill-shaped buttons and cards, and a dark-pine project card system. Light theme by default with a full dark theme via [data-theme="dark"].
  
colors:
  primary: "#2f6b45"
  primary-light: "#4e9a4a"
  accent: "#f37b3d"
  amber: "#e0a83f"
  mint: "#8fd9c4"
  canvas: "#ffffff"
  canvas-soft: "#f7f9f7"
  mint-wash: "#edfaf0"
  mint-100: "#eaf3ea"
  pine-950: "#0f1c16"
  pine-900: "#14251d"
  pine-800: "#1b2e24"
  publication-panel: "#123832"
  ink: "#14241b"
  muted: "#6b756e"
  hairline: "#e7e7e2"
  on-primary: "#ffffff"
  # dark theme
  dark-canvas: "#0b1510"
  dark-surface: "#121f18"
  dark-elevated: "#1e2e26"
  dark-ink: "#e8efe9"
  dark-muted: "#8a9b8e"
  dark-primary: "#7fd49c"

typography:
  display:
    fontFamily: myriadb
    fontSize: 56px
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: -0.02em
  heading:
    fontFamily: myriadb
    fontSize: 35px
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: 0
  card-title:
    fontFamily: myriadb
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  body:
    fontFamily: Lato
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0
  body-lg:
    fontFamily: Lato
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: 0
  body-sm:
    fontFamily: Lato
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: 0
  nav:
    fontFamily: Lato
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.02em
  ui:
    fontFamily: Lato
    fontSize: 13.5px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  caption:
    fontFamily: Lato
    fontSize: 13px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.1em
  micro:
    fontFamily: Lato
    fontSize: 11.5px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: 0.03em
  eyebrow:
    fontFamily: myriadb
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0
  bengali:
    fontFamily: Noto Serif Bengali
    fontWeight: 400
    lineHeight: 1.7

rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 10px
  xl: 14px
  card: 18px
  panel: 16px
  pill: 50px
  full: 999px
  organic: "34px 18px 18px 18px"

spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  xxl: 32px
  xxxl: 40px
  section: 100px

components:
  header:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    height: 76px
    backdrop: "blur(14px) saturate(1.4)"
  nav-link:
    typography: "{typography.nav}"
    textColor: "{colors.ink}"
    activeIndicator: "{colors.primary-light}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "14px 28px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    borderColor: "{colors.primary}"
    rounded: "{rounded.pill}"
    padding: "14px 28px"
  button-read-more:
    backgroundColor: "{colors.primary-light}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    padding: "7px 15px"
  icon-button:
    backgroundColor: "rgba(0,0,0,0.06)"
    textColor: "{colors.ink}"
    size: 42px
    rounded: "{rounded.full}"
  eyebrow-chip:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    borderColor: "{colors.primary}"
    typography: "{typography.eyebrow}"
    rounded: "{rounded.pill}"
    padding: "6px 16px"
  hero:
    height: 700px
    background: "full-bleed photo"
    textColor: "{colors.on-primary}"
  stat-card:
    backgroundColor: "{colors.canvas}"
    numberTypography: "{typography.display}"
    numberColor: "{colors.primary}"
    labelTypography: "{typography.caption}"
    labelColor: "{colors.muted}"
  about-item:
    borderColor: "{colors.hairline}"
    iconSize: 54px
  thematic-box:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    shadow: "0 4px 20px rgba(0,0,0,0.06)"
    padding: "{spacing.md}"
  project-card:
    backgroundColor: "{colors.pine-800}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.card}"
    imageAspect: "1 / 1"
  status-ongoing:
    backgroundColor: "rgba(224,168,63,0.16)"
    textColor: "#a8720e"
    rounded: "{rounded.full}"
  status-completed:
    backgroundColor: "rgba(111,155,94,0.18)"
    textColor: "#4c7a3f"
    rounded: "{rounded.full}"
  publication-card:
    backgroundColor: "{colors.publication-panel}"
    textColor: "{colors.on-primary}"
    borderColor: "rgba(143,217,196,0.18)"
    rounded: "{rounded.xl}"
  gallery-card:
    rounded: "{rounded.xl}"
    aspectRatio: "3 / 4"
  input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    borderColor: "rgba(15,28,22,0.15)"
    rounded: "{rounded.full}"
    padding: "9px 18px"
  table-header:
    backgroundColor: "{colors.pine-900}"
    textColor: "{colors.on-primary}"
    padding: "12px"
  footer:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.muted}"
    paddingTop: "70px"
---

# NACOM Design System

## Overview

Nature Conservation Management (NACOM) is a Bangladeshi environmental organization founded in 1987. The website is a content-heavy institutional site — 19 static HTML pages covering the organization, its projects, publications, media, partners and contact details — and it is built as plain HTML/CSS/JS with no framework.

The visual language is **botanical and institutional**, not corporate-tech: a white canvas, soft mint and sage washes, deep forest-green type, and a single warm orange accent used for secondary icons and the mobile menu button. Colour is carried by photography first — full-bleed landscapes, wildlife and community images in the hero carousel, the about collage, project cards and gallery — and the interface chrome stays quiet around it.

Typography is the strongest brand signal. Headlines are set in **Myriad Pro Bold** (`myriadb`), loaded from `assets/fonts/MYRIADPRO-BOLD.OTF`; body copy and UI are **Lato**. The logo name is uppercase Myriad with `0.18em` tracking. When the visitor switches to Bangla, the entire translated surface switches to **Noto Serif Bengali** via `html:lang(bn)`.

The layout is a 1280px container on a 4px/8px rhythm. Sections are airy (72–100px vertical padding), cards are rounded and pill-heavy (50px to 999px), and project content switches to a dark-pine card/table system on `projects.html` and `project.html`.

**Key characteristics**

- White canvas with a botanical wash ladder: `#ffffff` → `#f7f9f7` → `#edfaf0` → `#eaf3ea`.
- One structural accent — forest green (`#2f6b45` / `#4e9a4a`) — plus a warm orange (`#f37b3d`) used sparingly for icons and the mobile menu.
- Myriad Pro Bold display + Lato body; Bangla mode swaps in Noto Serif Bengali.
- Full-bleed 700px photo hero with a fade carousel, white type and text shadows.
- Outlined green "eyebrow" chips (32px, pill-shaped) introduce every section.
- Pill language everywhere: buttons are 50px-radius pills, thematic cards are 50px pills, status badges are 999px.
- Dark-pine (`#1b2e24`) project cards and table headers inside an otherwise light page.
- Photographic, not illustrated: images are the colour; iconography is small circular image tiles (green/orange).
- Light theme by default with a complete `[data-theme="dark"]` override set.

**Taste calibration (for future work)**: BOLD 6 / MOTION 5 / DENSITY 7 — the site is photo-led and confident but not experimental; motion is functional (carousel, hover lifts); density is high on listing pages.

---

## Colors

> Source of truth: `assets/css/style.css` `:root` plus the page-scoped token blocks in `projects.css`, `image.css`, `publicaton.css` and `video.css`.

### Brand & Accent

| Token | Hex | Use |
|---|---|---|
| `{colors.primary}` | `#2f6b45` | Headline accent, outlined chip border/text, primary button fill, logo name, map heading |
| `{colors.primary-light}` | `#4e9a4a` | Hover fills, link accents, "Read more" pills, thematic icon circles |
| `{colors.accent}` | `#f37b3d` | Warm secondary icon circles, mobile menu button |
| `{colors.amber}` | `#e0a83f` | "Ongoing" status tint, map "ongoing" dot |
| `{colors.mint}` | `#8fd9c4` | Publication card CTA fill, publication borders |
| `{colors.on-primary}` | `#ffffff` | Text/icons on green, pine and orange fills |

The site deliberately has **one** structural accent (green). Orange is a secondary, used for small areas — never for large surfaces and never as a gradient headline.

### Surface & Neutrals (light theme)

| Token | Hex | Use |
|---|---|---|
| `{colors.canvas}` | `#ffffff` | Page background, header, stat band, thematic cards, footer |
| `{colors.canvas-soft}` | `#f7f9f7` | Projects section band, section alternation |
| `{colors.mint-wash}` | `#edfaf0` | Thematic Area section background |
| `{colors.mint-100}` | `#eaf3ea` | Soft panels, video player frame, filter chips |
| `{colors.pine-950}` | `#0f1c16` | Deepest text/borders, overlay baselines |
| `{colors.pine-900}` | `#14251d` | Projects table header |
| `{colors.publication-panel}` | `#123832` | Publication card panel (page-scoped `--pub-bg-panel`) |
| `{colors.pine-800}` | `#1b2e24` | Project card surface |
| `{colors.ink}` | `#14241b` | Primary text |
| `{colors.muted}` | `#6b756e` | Secondary text, captions, footer links |
| `{colors.hairline}` | `#e7e7e2` | 1px dividers, about list rules |

### Dark theme

Applied by `data-theme="dark"` on `<html>` and toggled from the header moon button. A `[data-theme="dark"]` block in `style.css` re-maps the same variables, so components inherit automatically:

| Variable | Light | Dark |
|---|---|---|
| `--dark-bg` (page surface) | `#ffffff` | `#0b1510` |
| `--dark-bg-2` (soft surface) | `#f4f7f4` | `#121f18` |
| `--light-bg` | `#f5f5f5` | `#1e2e26` |
| `--text-dark` | `#14241b` | `#e8efe9` |
| `--text-muted` | `#6b756e` | `#8a9b8e` |
| `--text-light` | `#ffffff` | `#f5f5f0` |
| `--green` | `#4e9a4a` | `#7fd49c` |
| `--green-dark` | `#2f6b45` | `#4e9a4a` |
| `--orange` | `#f37b3d` | `#ffbf00` |

Dark theme also overrides the header to `rgba(11,21,16,0.72)` with blur, the thematic dot pattern, the map info panel, project cards, footer, cards and carousels. Any new component must be checked in both themes.

### Status colours

| State | Background | Text |
|---|---|---|
| Ongoing | `rgba(224,168,63,0.16)` | `#a8720e` (amber-brown) |
| Completed | `rgba(111,155,94,0.18)` | `#4c7a3f` (leaf green) |

---

## Typography

### Families

- **`myriadb`** — `MYRIADPRO-BOLD.OTF` (weight 900 declared), the display face. Used for the logo name, hero headline, section headings, card titles, table headers, thematic titles.
- **`myriadpro`** — `MYRIADPRO-REGULAR.OTF`, loaded and available but not used in the current UI.
- **`Lato`** — Google Fonts, the body/UI face (400 / 600 / 700 / 900). Everything functional is Lato.
- **`Noto Serif Bengali`** — Google Fonts, forced for `html:lang(bn)` on body, `[data-longs]` and `[data-longs-html]`, and for the "বাংলা" switch label.
- **Font Awesome 6.7.2** (CDN) — social and utility icons.

### Hierarchy

| Token | Family | Size | Weight | Line height | Tracking | Use |
|---|---|---|---|---|---|---|
| `{typography.display}` | myriadb | `clamp(2.2rem, 4vw, 3.5rem)` ≈ 35–56px | 800 | 1.1 | -0.02em | Hero headline (max-width 430px) |
| `{typography.heading}` | myriadb | 2.2rem / 35px | 800 | 1.25 | 0 | Section and map headings |
| `{typography.eyebrow}` | myriadb | 2rem / 32px | 600 | 1.2 | 0 | Outlined section chips |
| `{typography.card-title}` | myriadb | 18px | 600 | 1.3 | 0 | Project, publication, video titles |
| `{typography.body-lg}` | Lato | 1.2–1.6rem | 400 | 1.5 | 0 | Hero description |
| `{typography.body}` | Lato | 16px | 400 | 1.6–1.7 | 0 | Paragraphs |
| `{typography.body-sm}` | Lato | 0.95rem / 15px | 400 | 1.7 | 0 | Supporting paragraphs, map copy |
| `{typography.nav}` | Lato | 1rem | 600 | 1.3 | 0.02em | Header navigation |
| `{typography.ui}` | Lato | 13.5px | 600 | 1.3 | 0 | Filter buttons, form UI |
| `{typography.caption}` | Lato | 0.82rem / 13px | 600 | 1.3 | 0.1em | Stat labels, meta rows, uppercase |
| `{typography.micro}` | Lato | 11.5px | 700 | 1.2 | 0.03em | Status pills, hero eyebrow (0.85rem / 0.18em) |

### Rules

- Headlines use Myriad Bold; **never** fake bold on Lato with heavy `text-shadow`.
- Hero eyebrow is small caps-style: `0.85rem`, `700`, `0.18em`, uppercase, white, inside a translucent green pill.
- Section eyebrows are visually the opposite: large (`2rem`), green, outlined, sentence case — one per section, no emoji.
- Bangla mode must keep Font Awesome glyphs and Latin-only strings on Lato (the `html:lang(bn)` rule is scoped to translated nodes only).
- Numbers use tabular figures in the stat band (`font-variant-numeric: tabular-nums`).

---

## Layout

### Container & grid

- `--container-width: 1280px`; `.container` is `max-width: 1280px; margin: 0 auto; padding: 0 24px`.
- Header uses the container with a 32px gap and sticky positioning.
- Home page grids: stats `repeat(4, 1fr)`; project cards `repeat(4, 1fr)` (gap 22–24px) collapsing to 2 then 1; about `1fr 1fr` with 60px gap; map layout `1fr 1fr`.
- Listing pages: projects uses `260px` filter sidebar + fluid table (1280px max); publications use `repeat(auto-fill, minmax(260px, 1fr))`; gallery `repeat(4, 1fr)`; partners `auto-fill minmax(260px, 1fr)`.

### Spacing system

The stylesheet is not fully tokenised; this is the recurring rhythm it uses (base 4px, dominant 8px):

| Token | Value | Typical use |
|---|---|---|
| `{spacing.xxs}` | 4px | Icon gaps, chip micro spacing |
| `{spacing.xs}` | 8px | Button icon gap, compact stacks |
| `{spacing.sm}` | 12px | Nav gaps inside items, meta |
| `{spacing.md}` | 16px | Card interior, chip padding |
| `{spacing.lg}` | 20px | Header action gap, card body |
| `{spacing.xl}` | 24px | Grid gaps, container padding |
| `{spacing.xxl}` | 32px | Header gap, page top padding |
| `{spacing.xxxl}` | 40px | Footer column gap, toolbar padding |
| `{spacing.section}` | 72–100px | Section vertical rhythm |

Section padding values as implemented: stat band 72px, about 100px, projects 100px, partners 100px, thematic 90px/80px, footer top 70px.

### Breakpoints

| Width | What changes |
|---|---|
| `> 1080px` | Full 4-column stat, project and gallery grids; filter sidebar visible |
| `1080px` | Project grid → 2 columns |
| `1024px` | Home project grid → 2 columns; gallery → 3 |
| `1150px` (with `min-width: 861px`) | Projects table compresses columns before scrolling |
| `900px` | Navigation collapses to the menu button; map/about stack |
| `860px` | Projects page loses sidebar; filters move into the toolbar dropdowns |
| `768px` | Hero shortens, type scales down |
| `700px` | Gallery → 2 columns |
| `640px` / `580px` | Buttons go full-width or stack; hero content tightens |
| `560px` | Home project grid → 1 column |
| `480px` | Gallery → 1 column; smallest type scale |

### Responsive behaviour

- Header: desktop nav with hover dropdowns; at 900px and below the nav becomes a slide-down panel driven by `menuToggle`, and the orange menu button appears.
- Hero: Swiper fade carousel at a fixed 700px on desktop, reduced height on small screens; arrows stay visible, pagination is a thin bar.
- Tables: the projects table horizontally scrolls inside `.projects-table-wrap` rather than breaking the page; on mobile rows become stacked cards.
- Images: all photographic, `object-fit: cover`, lazy-loaded in listings.
- Never disable zoom; every viewport meta is `width=device-width, initial-scale=1` (no `user-scalable=no`).

---

## Elevation & Depth

Depth is soft and photographic. Cards sit 4–10px above the page with low-opacity pine-tinted shadows; nothing uses heavy drop shadows.

| Level | Treatment | Use |
|---|---|---|
| 0 | flat canvas (`#ffffff` / `#f7f9f7` / `#edfaf0`) | Page and section backgrounds |
| 1 | hairline `#e7e7e2` or `rgba(15,28,22,0.08)` | About rows, project card edge, table dividers |
| 2 | `0 4px 20px rgba(0,0,0,0.06)` | Thematic area pill cards, contact/partner cards |
| 3 | `0 10px 24px rgba(15,28,22,0.12)` | Hovered project cards (with `translateY(-3px)`) |
| Floating | `0 24px 48px rgba(0,0,0,0.10)` | Header dropdown panels |
| Frosted | `blur(14px) saturate(1.4)` + `rgba(255,255,255,0.78)` | Sticky header (dark: `rgba(11,21,16,0.72)`) |

Focus rings use a green halo: `0 0 0 3px rgba(111,155,94,0.15)`.

---

## Shapes

### Radius scale (as used)

| Token | Value | Use |
|---|---|---|
| `{rounded.xs}` | 4px | Small image corners, micro elements |
| `{rounded.sm}` | 6px | Header dropdown panel |
| `{rounded.md}` | 8px | Small controls, badges |
| `{rounded.lg}` | 10px | Global `--radius` |
| `{rounded.xl}` | 14px | Gallery, publication, contact, video cards |
| `{rounded.panel}` | 16px | Map frame, some panels |
| `{rounded.card}` | 18px | Project cards (`projects.css`), homepage project images |
| `{rounded.organic}` | `34px 18px 18px 18px` | Signature leaf-like card corner (projects scope) |
| `{rounded.pill}` | 50px | Primary/outline buttons, section eyebrow chips, thematic boxes |
| `{rounded.full}` | 999px | Status pills, "View"/"Read more" pills, filters, icon buttons, socials |

### Geometry principles

- Big surfaces are **either** softly rounded 14–18px **or** fully pill-shaped — not mid-radius.
- Circular icon tiles (52–54px) sit inside pill cards; images in the about collage use an organic corner (large top-left radius).
- Avatar/logo frames are circles (`50%`).
- Hero is intentionally **square-cornered and full-bleed** — no radius, no card.

---

## Components

### Header

Sticky, frosted white (`rgba(255,255,255,0.78)`, blur 14px), 1px bottom rule `rgba(0,0,0,0.06)`. Left: NACOM logo (70px wide, 10px vertical padding) + uppercase Myriad name (0.95rem, 900, 0.18em tracking, max-width 180px). Right: nav, language switch, theme toggle and (mobile) menu button.

- **Nav links**: Lato 1rem/600, `#14241b`; animated 2px green underline grows from left on hover; active state keeps it at 100%.
- **Dropdowns**: absolutely positioned 220px panel, white, 1px `rgba(0,0,0,0.06)`, 6px radius, `0 24px 48px rgba(0,0,0,0.10)` shadow, 10px padding; opens with a small downward translate; 180ms grace period on pointer leave.
- **Icon buttons**: 42×42px circle, `rgba(0,0,0,0.06)` fill; mobile menu button uses `--orange` with white glyph.
- **Language switch**: pill capsule with ENG on the left (green) and বাংলা on the right (dark), a rounded checkbox toggle between them.
- **Theme toggle**: 42px circle moon glyph; flips `data-theme`.

### Buttons

Base `.btn`: inline-flex, 8px gap, `14px 28px` padding, 50px pill radius, Lato 600 0.95rem, `0.4px` tracking, nowrap, relative + overflow hidden for the shine sweep.

| Variant | Fill | Text | Border |
|---|---|---|---|
| `btn-shine` (primary) | `--green-dark` `#2f6b45` | white | transparent |
| `btn-outline` | transparent | `--green-dark` | 1.5px `--green-dark`; fills green on hover |
| `btn-dark` | `--dark-bg-2` | white | `rgba(76,175,110,0.4)` |

Hover: a mint sheen (`rgba(76,175,110,0.25)`) sweeps across, a tiny wobble/rotation keyframe plays, and the label shakes 4px. On touch and small screens, the button may go full-width.

Small pills: `.view-btn` / "Read more" — `#7fd8b5`/`--green` fill, pine text, 7px 15px, 999px.

### Section eyebrow chip

`.eyebrow`: inline-block, 1px `--green-dark` border, 50px radius, 6px 16px padding, 2rem Myriad 600, green text. Used as the only section label pattern ("NACOM at a glance...", "Our Reach", "Thematic Area", "Significant Initiatives", "News and Events", "Networks and Partners"). No icons, no emoji.

### Hero carousel

`section.hero-section` with a black backing and `.hero-carousel` at 700px height; Swiper fade, 3s autoplay, 700ms speed, loop, always-visible 44px circular arrows (translucent dark), thin pagination. `.hero-slide` is a full-bleed `background-image` with `cover`; `.hero-content` is the 1280px container in a left column with the eyebrow pill, display headline, 1.2–1.6rem description, pill CTA and an inline stat (1.5rem/800 number + small label). Text is white with `0 24px 24px rgba(0,0,0,0.8)` / `0 1px 14px rgba(0,0,0,0.45)` shadows.

### Stat band

White band, 72px vertical padding, 4 equal columns with hairline vertical dividers. Number: `clamp(2.2rem, 3.2vw, 3rem)`, 800, `--green-dark`, tabular numerals. Label: 0.82rem, 600, uppercase, 0.1em tracking, muted.

### About / mission list

Two-column: a photo collage (bird photo in an organic-cornered mask + a rounded overlapping community photo, decorative green shape behind) and a content column with the eyebrow chip, a bold 1.4rem statement, then `.about-item` rows — 54px circular icon image, 18px gap, 18px vertical padding, 1px `#e7e7e2` bottom rule, title (Myriad, 1rem) and supporting text.

### Thematic Area (why section)

`#edfaf0` band with a faint dot grid (`radial-gradient` pattern). Header eyebrow chip, then a 3-column composition: 6 white pill cards left, 6 center, a tall photo frame right. Each `.why-box` is a white 50px-radius pill, 14px padding, 52px circular icon tile (green `#4e9a4a` or orange `#f37b3d`) with a 36–40px PNG icon, Lato 1rem/600 label, and four corner accents. Hover reveals the associated `data-image` as a preview. Icons are real PNG assets from `assets/img/icons/`, never emoji.

### Map panel

Two columns: an info panel (eyebrow, 2.2rem/800 heading, 0.95rem copy, legend dots, three stats) and a Leaflet map frame up to 600×700px with 16px radius, light green district polygons, amber dots for ongoing and green for completed projects. Leaflet is vendor code kept together and unchanged in the root `map/` folder: `map/leaflet.css`, `map/leaflet.js`, source/maps, and `map/images/` marker files.

### Project card

Dark pine card (`--pine-800 #1b2e24`), 18px radius, 1px `rgba(15,28,22,0.08)` edge, `overflow: hidden`. Square 1:1 image on top. Body: 18px/18px/20px padding, 10px gap — Myriad title (white, clamped to 2 lines), status pill (11.5px uppercase, 999px), then location and start date in 12–13px muted-white, and a white "View" pill aligned right. Hover lifts 3px with `0 10px 24px rgba(15,28,22,0.12)`.

### Projects listing page

- Layout: `260px` sidebar + main, 1280px, 32px top / 64px bottom padding.
- Filters: search field (pill, 1px border), status buttons, dropdown filters (`filter-dd__btn` white pill 999px, 13.5px/600), and a checkbox filter list with counts.
- Table: `.projects-table` with a pine header (`#14251d`), white 600 Myriad header text, 12px cell padding, hairline row rules, status pills, and mint "Read more" pills. Wrapped in a horizontally scrollable container. Mobile converts rows to stacked cards.
- Pagination: pill page buttons.

### Project detail page

`project.html` / `/project?id=` is tuned for the site's older readers: larger type, one obvious reading order, no decorative borders.

- The cover photograph is the masthead: `clamp(340px, 46vw, 620px)` tall, 14px radius, under a deep two-layer scrim — a 0.38–0.9 vertical wash plus a 0.62→0.08 left-to-right wash — so white type reads on any photo. `PROJECT` eyebrow (12.5px, `0.22em`), the title in white Myriad at `clamp(22px, 2.6vw, 34px)` and a cream status pill sit bottom-left in a caption capped at `min(1080px, 92%)`, inset 58–66px from both edges to clear the previous/next buttons. The title has no `max-width` and no `text-wrap: balance` (`pretty` instead), so a long project name runs the width of the photograph — three full lines at 1440px rather than four narrow ones in a half-width column.
- The hero is a small carousel over the project image plus its gallery: 44px transparent chevron buttons at mid-height (top corners on phones) and 8px centred dots at the bottom; a project with one photograph hides both.
- One facts card under it, two symmetrical 3-column rows: a tinted row (start date, end date, budget) over a white row (implementing organisation, donor organisation, location) — country is not repeated because the location already carries it. Each cell has a muted 15px Font Awesome icon top-right. Labels 11.5px uppercase muted; values 16.5px/700 pine, tabular figures. Both rows become label/value rows below 900px.
- Two columns below: description (`17px / 1.85`, 68ch) with a 3-up gallery left, and a sticky map card right (`top: 104px`, map 260px tall).
- Gallery thumbnails are 2:1 buttons (10px radius) with a zoom-in cursor and a dark expand icon on hover/focus. Clicking one opens a lightbox: a fixed full-screen `rgba(5,14,10,.88)` backdrop with `blur(10px)`, and a compact panel that shrink-wraps the photograph — `width: fit-content`, hairline edge, 14px radius — so a portrait shot is a tall narrow card and a panorama a wide short one. The photograph is sized by proportions only (`width/height: auto`, `object-fit: contain`) and capped at `100vh - (2 × gap) - 60px`, so portrait, panorama and square all fit without cropping or letterboxing. The chrome is pinned to the viewport, not to the photo: `1 / N` in the top-left corner, a 40px close button in the top-right corner and 40px arrows at mid-height on the left and right edges — the same coordinates for every image. Plus Escape/←/→ keys, backdrop click to close, scroll lock and focus returned to the thumbnail. Duplicate thumbnails collapse so the counter stays honest. On touch screens both the cover and the viewer are sliders: a sideways drag is claimed only once it is clearly horizontal (a vertical scroll or a tap on a button is left alone), the photograph follows the finger with resistance, and on release past 44px the neighbour slides in from the edge the gesture came from. A swipe that ends on the backdrop never closes the viewer.
- "More projects" closes the page with four light cards: hairline edge, 16:10 image, 15.5px/700 title clamped to two lines, cream status pill.
- All surfaces come from `.detail-page` scoped tokens (`--surface`, `--line`, `--text`, `--muted`, `--strong`), which are re-mapped in `[data-theme="dark"]` so the page has a real dark treatment.

### News & events carousel

Heading block with an eyebrow and 2.2rem heading; 3-up card carousel with meta line (green dot + category + date), Myriad title clamped to 2 lines, thin bottom border, left/right 40px circular nav buttons (white with hairline border), and a thin green pagination bar. 3.2s autoplay, pause on hover; the card rail uses 2.8s.

### Partner logos

Centered heading block and a continuous linear-scrolling logo rail (Swiper, 4000ms linear scroll speed, no controls), each logo in a white slide with generous padding. 26 partner marks.

### Publication cards

The `/publication` listing opens with a compact masthead (small uppercase eyebrow chip, 1.45–1.95rem Myriad title, 0.86rem copy, hairline rule) and then three light cover cards that fill the row: white surface, 1px hairline, 10px radius, 16:10 cover cropped from the top so each cover keeps its own title band. Title in ink 1rem Myriad clamped to two lines; CTA is a green (`#2f6b45`) pill sitting bottom-left, 44px tall. Hover lifts the card 3px with a green-tinted border, `0 14px 28px` shadow and a 1.05 image zoom; the same states exist in dark theme. The document, IEC, event and thematic listings keep the deep teal panel (`#123832`), mint hairline, 14px radius and 4:3 cover with a mint "Read More" pill. The publication detail page has a back link, a 2-column cover/info grid, and an embedded PDF viewer.

### Gallery

Compact masthead (small uppercase eyebrow chip, 1.45–1.95rem Myriad title, 0.86rem copy, hairline rule) over a 4-column grid (3/2/1 at 992/700/480px) of 4:3 cards with 10px radius, 1px hairline and `object-fit: cover`. Hover lifts the card 3px with a green-tinted border, `0 14px 28px` shadow and a 1.05 image zoom. The caption is a mint (`#8fd9c4`) pill that rises into view on hover/focus over a bottom black-to-transparent scrim (hidden by default, revealed on hover, disabled under reduced motion, always shown on touch).

### Video page

Mint panel player (16:9, 14px radius) with title and meta below, plus a 3-column thumbnail list where the active card gets a mint border. Cards are square-cornered pine thumbnails with a centered translucent play circle and an accessible focus ring.

### Contact page

Centered 42px heading, three 14px-radius contact cards (`#cae8d4` background, white when active) with 38px icons, 30px card headings and 18px links; below, a two-column map iframe (14px radius, 470px) and contact form.

### Partner / member cards

Auto-fill grid of 260px-minimum white cards, 2.25rem padding, soft `0 0 15px rgba(0,0,0,0.09)` shadow, circular avatar/logo, bold 1.25rem name and 0.875rem muted description. (Legacy cards in `partner.css` still carry a purple `#8b5cf6` badge — treat that as a bug and use green or orange in new work.)

### Footer

White footer (`--dark-bg`), 70px top padding, 3-column grid `1.4fr 1fr 1fr` with 40px gaps and a hairline bottom rule. Column 1: 70px logo, short mission sentence, four 38px circular social buttons (gray → green on hover). Columns 2–3: 1.1rem/700 headings, muted links, 20px Font Awesome contact icons. Bottom bar: small copyright left, legal links right.

### Inputs

Pill search and filter controls: white fill, `rgba(15,28,22,0.15)` 1px border, 9px 18px padding, 13.5px/600 Lato, inner icon. Focus uses the green halo rather than a browser outline. Every async submit must show an explicit loading state (spinner) while pending.

---

## Motion

- Functional, not decorative. Default easing `ease`; durations 120–300ms for UI, 700ms for hero slide fades, 2800–4000ms autoplay delays.
- Hover lifts: 2–4px translate with a soft shadow increase (project, publication, video, thematic cards).
- Header underline grows 0→100% width in 350ms `cubic-bezier(0.25,0.46,0.45,0.94)`.
- Buttons: shine sweep + wobble/shake keyframes on hover (`.btn-shine`).
- Dropdowns: 8px downward translate + 180ms grace period.
- Carousels: hero fade, news slide, partners continuous marquee; hover pauses autoplay.
- `prefers-reduced-motion: reduce` removes card/gallery/video transitions; extend this to any new animated component.
- No parallax, no scroll-jacking, no gradient text animation.

## Iconography & imagery

- **Icons**: Font Awesome 6.7 for social/utility glyphs; the 13 thematic icons are bespoke PNG illustrations (`assets/img/icons/air.png`, `climate.png`, `community.png`, `disaster.png`, `energy.png`, `idea.png`, `livinghood.png`, `oil.png`, `security.png`, `tree.png`, `treen.png`, `water.png`, `women.png`). No emoji above headings.
- **Photography**: documentary/environmental — wildlife, mangrove and river landscapes, community workshops, seedlings, coastal livelihoods. Treated as the primary colour source; UI chrome stays neutral. Images are `object-fit: cover` and lazy-loaded in lists; hero slides use `background-image` with `cover`.
- **Logo**: `assets/img/nacom-logo-1.png`, used in header, footer and as favicon.

## Accessibility

- Viewport always allows pinch-zoom (`width=device-width, initial-scale=1`); do not add `user-scalable=no` or `maximum-scale=1`.
- Hit targets: icon buttons are 42px, social circles 38px, buttons ≥ 44px tall; ensure a minimum 44×44px touch area on mobile (pad small pills where needed).
- Never remove focus outlines without replacement — use the green halo `0 0 0 3px rgba(111,155,94,0.15)` or a 2px visible ring.
- Every icon-only control (menu, theme, language, carousel arrows, gallery close) needs an `aria-label`.
- Carousels expose `aria-label` on nav buttons; decorative images use empty `alt=""`, informative images a real `alt`.
- Bangla switch changes `lang` on `<html>` so screen readers and font fallback both follow.
- Contrast: `#14241b` on white and white on `#2f6b45` pass; do not put `#6b756e` on mint washes for body-size text.
- Async actions show a visible spinner/loading state; no silent waits.

## Do's and Don'ts

### Do

- Keep the canvas white/mint and let photography carry colour.
- Use forest green for all structural accents, CTAs, links and active states.
- Set headings in Myriad Bold, body/UI in Lato; switch whole translated surfaces to Noto Serif Bengali.
- Use the outline eyebrow chip as the section label — one per section, no icon.
- Prefer pills (50px/999px) for controls and 14–18px radii for large media cards.
- Keep the hero full-bleed and square-cornered.
- Check every change in light **and** dark theme, at 1440px and 390px.
- Use SVG or the existing PNG icon set; give every control a ≥44px touch area.

### Don't

- Don't introduce a second brand colour beyond green/orange; no purple, indigo or blue accents (the legacy `#8b5cf6` partner badge is a bug).
- Don't use gradient text headlines or purple-to-blue gradients anywhere.
- Don't place emoji icon tiles above feature headings.
- Don't add heavy shadows, glassmorphism beyond the header, or rounded hero imagery.
- Don't put dark text directly on busy photography without a scrim/shadow.
- Don't break the 1280px container rhythm with full-width text blocks.
- Don't disable pinch-zoom, remove focus rings, or ship async buttons without a loading state.

---

## File Structure & Conventions

All pages live in the **project root**; site-owned shared assets live under `assets/` and are referenced from root HTML with page-relative paths (`assets/css/...`, `assets/js/...`, `assets/img/...`). The third-party Leaflet package is intentionally kept unmodified in `map/` (renamed from `dist/`, then from the dot-folder `.map/` so GitHub Pages/Jekyll publishes it; a root `.nojekyll` is also present) with its own CSS, JS, map and image paths. Page-to-page links are mixed: some pages use server-root paths (`/projects.html`, which need a server rather than `file://`) and others use plain relative links (`convention.html`); when adding links, prefer the relative form used by the target page's own navigation.

```
/
├── index.html                Home — hero, stats, about, map, thematic, projects, news, partners
├── about.html                Organization overview
├── projects.html             Current work — filter sidebar + project table (+ map)
├── project.html              Past work / project detail (+ Leaflet map)
├── news.html                 News & events listing
├── event.html                Events
├── publication.html          Publications listing
├── document.html             Documents
├── iec.html                  IEC materials
├── convention.html           CITES handbook download + PDF viewer
├── image.html                Photo gallery
├── video.html                Video library
├── team.html                 Team
├── executive.html            Executive committee
├── partner.html              Partners & members
├── themetic.html             Thematic area detail
├── themasing.html            Thematic area presentation
├── contact.html              Contact cards, map and form
├── sitemap.html              Human-readable sitemap
├── DESIGN.md                 This design system
├── AGENTS.md / CLAUDE.md     Agent rules
├── skill-instructions.md     Skill workflow
├── assets/
    ├── css/
    │   ├── style.css         Global tokens, header, hero, stats, about, map, why, footer, themes, lang
    │   ├── carousel.css      Swiper rails: hero, cards, news, logos
    │   ├── projects.css      Projects table, filters, project cards, pagination
    │   ├── project.css       Project detail page
    │   ├── publicaton.css    Publications/documents/IEC cards and PDF viewer
    │   ├── image.css         Gallery grid and cards
    │   ├── video.css         Video player and thumbnail list
    │   ├── partner.css       Partner/member cards
    │   ├── contact.css       Contact cards, map, form
    │   ├── themasing.css     Thematic area presentation
    ├── js/
    │   ├── script.js         Header, menu, theme, dropdowns, home cards
    │   ├── carousel.js       Swiper wrappers (hero, cards, news, logos)
    │   ├── projects-data.js  Project dataset (titles, images, status, location)
    │   ├── projects.js       Projects listing: filters, table, pagination
    │   ├── project-details.js Project detail rendering
    │   ├── map.js            Leaflet project map
    │   ├── newmap.js         Home/past-work Leaflet map with divisions/districts
    │   ├── Divisions.js      BD divisions GeoJSON
    │   ├── bd-districts.js   BD districts GeoJSON
    │   ├── lang.js           EN/BN dictionary and language switch
    │   └── video.js          Video page player switching
    ├── img/                  All photographs and logos (flat PNG/JPG/JPEG/WEBP/SVG)
    │   ├── icons/            13 thematic PNG icons
    ├── fonts/                MYRIADPRO-REGULAR.OTF, MYRIADPRO-BOLD.OTF
    ├── pdf/                  CITES handbook (download + iframe source)
    └── videos/               1.mp4, 2.mp4, 3.mp4
├── map/                     Unmodified Leaflet vendor package (formerly dist/)
│   ├── leaflet.css
│   ├── leaflet.js (+ source/map files)
│   └── images/                Leaflet controls and marker artwork
```

**Conventions**

- New site CSS goes in `assets/css/`, new JS in `assets/js/`, images in `assets/img/` (icons in `assets/img/icons/`). Do not add root-level asset files.
- CSS references its own assets relative to the stylesheet (`../img/...`, `../fonts/...`), not from the HTML root.
- `map/` is a vendor boundary: keep Leaflet's CSS, JS, source maps and `images/` folder together and unmodified. The three pages that use it (`index.html`, `projects.html`, `project.html`) include `map/leaflet.css` and `map/leaflet.js`.
- Shared tokens live in `:root` in `style.css`; page scopes may extend them in their own file but must not redefine the brand green/orange.
- External CDNs in use: Swiper 11, Font Awesome 6.7.2, Google Fonts (Lato, Noto Serif Bengali), Unsplash imagery in some hero/about slides, CARTO/OSM map tiles.
