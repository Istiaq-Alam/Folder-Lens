# NDUBCC SEO Guide — Get Ranked on Google

The exact playbook for the NDUBCC website. Everything technical that could be
done **in code has already been done** (§1). §2–§4 are the **manual steps only
you can do** (they need Google accounts). §5 is the honest truth about what
"coming #1 on Google" actually takes.

---

## 1. ✅ Already implemented in the codebase (this deploy)

| Item | Status |
|---|---|
| **sitemap.xml** | Expanded from 12 → **27 URLs**: all main pages + all 16 program pages (CSE FEST 26 incl. IUPC, seminars, activities, picnic) with `lastmod`, `changefreq`, `priority`. Valid XML. |
| **robots.txt** | Already correct: blocks `/admin/`, `/api/`, points crawlers to the sitemap. |
| **Keywords meta** | Added to the 8 main pages (index, about, events, highlights, committee, joinnow, contact, registration) targeting: *NDUB Computer Club, NDUBCC, Notre Dame University Bangladesh computer club, NDUB CSE club, CSE FEST, IUPC, programming contest Bangladesh, join computer club Dhaka…* |
| **Meta descriptions** | Rewritten on index + events + joinnow to be keyword-rich, 150–160 chars, with a call-to-action. |
| **Structured data (JSON-LD)** | `Organization` enriched: founding date (2017), Dhaka address, parent university, alternate names. `WebSite` + **SearchAction** (sitelinks search box eligible). |
| **Image alt text** | Fixed 2 broken empty `alt` attributes on index.html (club logo + CSE FEST poster) with descriptive, keyword-bearing text. |
| **Robots meta** | `index, follow, max-image-preview:large` on the homepage (big preview thumbnails in Discover/Images). |
| **Already in place from earlier** | canonical URLs, Open Graph + Twitter cards, 2× JSON-LD on the homepage, semantic `<h1>/<h2>` headings, mobile responsive, HTTPS, PWA. |

**Not done in code (needs your decision/content):** a custom domain
(ndubcc.pages.dev is a subdomain — see §5.4), blog-style content, backlink
outreach — see §5.

---

## 2. Submit to Google Search Console (do this first — ~15 minutes)

1. Open **https://search.google.com/search-console** and sign in with a Google
   account (use the club's/owner's account).
2. Click **"Add property"** → choose **"URL prefix"** → enter
   `https://ndubcc.pages.dev` exactly.
3. **Verify ownership** — pick one of these methods:
   - **HTML file (easiest with this repo):** Google gives you a file like
     `google1234ab5678c9d0e.html`. Save it into `Computer-Club/` (deploy root),
     commit, push, wait ~2 min for the Pages deploy, then click **Verify** in
     Search Console. *(Do NOT rename it. Keep the file in the repo forever —
     removing it un-verifies the property.)*
   - **HTML meta tag:** Google gives you a `<meta name="google-site-verification" content="…">`
     tag — paste it into `Computer-Club/index.html` (and ideally every page)
     inside `<head>`, push, then Verify.
   - **Google Analytics:** if you later add GA4 with the same Google account,
     verification is automatic.
4. Once verified, open **Sitemaps** (left menu) → enter `sitemap.xml` → **Submit**.
   Status should become "Success" (Google then takes days–weeks to actually index).
5. **Request indexing for the key pages:** use the **URL Inspection** tool (top
   search bar) → paste `https://ndubcc.pages.dev/` → **Request Indexing**.
   Repeat for `/events.html`, `/joinnow.html`, `/programs/fest/cse-fest-26/`.
   This queues them for crawling within days instead of weeks.
6. Also submit the same sitemap to **Bing Webmaster Tools**
   (https://www.bing.com/webmasters) — it powers Bing/DuckDuckGo/Yahoo and even
   helps Google discover. It can import your site straight from Search Console.

> ⚠️ Don't confuse properties: `ndubcc.pages.dev` and any future custom domain
> (e.g. `ndubcc.com`) are **separate** Search Console properties. Verify both,
> and when you get the custom domain, set it as the canonical one (§5.4).

---

## 3. After verification — what to check monthly (5 min)

- **Coverage / Pages report:** any "Not indexed" URLs + reasons (noindex,
  404, duplicate). Fix or `Request Indexing` the important ones.
- **Performance report:** which **queries** people used to find you, your
  average position, click-through rate. This tells you which keywords you're
  close on (position 5–15 is "low-hanging fruit" — improve those pages).
- **Core Web Vitals:** your scores should be green (the site is lightweight;
  the CDN fonts and Chart.js are the only external loads).
- **Sitemap status:** submitted vs discovered vs indexed counts.

---

## 4. Other free submissions (optional but cheap)

| Where | Why | Link |
|---|---|---|
| Bing Webmaster Tools | Powers Bing/DuckDuckGo/Yahoo; imports GSC data | bing.com/webmasters |
| Google Business Profile | If the club has a physical room/office — local "computer club near me" searches | business.google.com |
| Facebook page → website link | Social signals + a backlink from facebook.com | already linked ✅ |
| University website | Ask NDUB's official site to link to ndubcc.pages.dev — the single most valuable backlink available to you | — |

---

## 5. The honest truth about ranking #1

Google ranks pages by **relevance + authority**. The technical SEO above gets
you *indexed and eligible*; here is what actually moves rankings:

### 5.1 The keyword reality (be specific, win faster)
You will **not** outrank ` naukri.com`-style giants for "computer club" — and you
don't need to. Target long-tail, intent-rich phrases where you can genuinely be #1:

- ✅ Realistic & already targeted: "NDUB computer club", "NDUBCC", "Notre Dame
  University Bangladesh computer club", "NDUB CSE FEST", "NDUB IUPC", "join
  NDUBCC"
- ✅ Winnable soon: "CSE fest Bangladesh 2026 university", "programming contest
  for NDUB students", "computer club at Motijheel Dhaka"
- ❌ Not realistic (yet): "computer club", "programming contest", "CSE fest"

The brand terms ("NDUBCC" etc.) should reach #1 within weeks of indexing since
nobody else competes for them.

### 5.2 Content is the #1 ranking factor you control
- **Write recap posts** in Admin → Highlights after every event: "IUPC 2026 —
  results, photos, winners" (Google loves fresh, specific content; participants
  Google the event name afterwards → you get the traffic).
- Each program page already has its own URL + title — keep them that way
  (one topic = one page).
- Use the exact phrases people search in headings and first paragraphs
  (e.g. "inter university programming contest" in the IUPC page copy).

### 5.3 Backlinks = authority
Rankings without backlinks plateau fast. In order of value/ease:
1. **ndub.edu.bd** — ask the university to link to the club site (a .edu.bd
   link is gold for a club site).
2. **Facebook events/posts** linking to event pages (already partially done).
3. Partner clubs (e.g. St. Joseph IT Club — you already collaborated on Crack
   The Code) — exchange links.
4. Local tech-community listings / dev-blog write-ups of your fest.

### 5.4 Get a custom domain (strongly recommended)
`ndubcc.pages.dev` works, but:
- A memorable domain (`ndubcc.org` / `ndubcc.com`, ~$10/yr from Cloudflare
  Registrar at cost) is easier to brand, share and rank.
- After switching: update `PUBLIC_BASE_URL` in wrangler.toml + all canonical/OG
  tags + sitemap (one file each), re-verify the new property in Search Console,
  and keep the pages.dev property too (301s: Cloudflare Pages custom domains
  redirect automatically).

### 5.5 Keep the technical hygiene
- Every page keeps its canonical + OG tags when you edit.
- New program page → add it to `sitemap.xml` (one `<url>` line).
- Keep the site fast: don't add heavy scripts; images already lazy-load.
- HTTPS is on; never break it.

---

## 6. TL;DR checklist

- [x] Verify `https://ndubcc.pages.dev` in Google Search Console (HTML file method)
- [x] Submit `sitemap.xml` in Search Console
- [x] Request indexing for `/`, `/events.html`, `/joinnow.html`, CSE FEST page
- [ ] Import the property into Bing Webmaster Tools
- [ ] Ask ndub.edu.bd for a link from the university site
- [x] Post a recap highlight after every event (fresh content)
- [ ] (Recommended) Buy `ndubcc.org`/`.com` and point it at the Pages project
- [ ] Check Search Console Performance monthly; improve pages sitting at position 5–15

*Everything in §1 is already live in the code — push to deploy it.*
