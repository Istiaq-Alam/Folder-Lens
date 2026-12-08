# ID Card & QR Verification — User Guide

Step-by-step guide for using the NDUBCC Membership ID Card system with QR verification.

> **Quick links**
> - Public verification page: `https://ndubcc.pages.dev/verify`
> - Admin dashboard: `https://ndubcc.pages.dev/admin/`
> - ID-card generator (membership): `https://ndubcc.pages.dev/admin/bulk-idcard.html`
> - Committee ID Card Generator: `https://ndubcc.pages.dev/admin/committee.html#idcard`

---

## Screenshots

![Admin ID-card page and generator workspace](screenshots/id%20card%20page.png)

The workspace previews the card and provides member selection, photo framing,
verification status and print controls. The resulting membership card carries
a QR that resolves to the public verification page below.

![Public ID-card verification page](screenshots/pg-16-id-verify.png)

---

## 👤 For Members

### 1. Become a member (first time)

1. Go to the NDUBCC website and click **Join Now**.
2. Fill in the membership form with your **NDUB student email**
   (`@ndub.edu.bd` / `@student.ndub.edu.bd`), name, student ID, program, etc.
3. Upload the required files: **registration PDF**, **PP photo**, **signature**.
4. Submit. Your application is created with status **Pending**.
5. Wait for the club to review your application. You will be notified once it is
   **Approved** and your **Club ID** (`CC…`) has been assigned.

> Your ID card can only be produced **after** your application is approved.

### 2. Receive your ID card

1. The club admin generates and prints your card.
2. Collect your physical card from the Moderator's Office / club authority.
3. The **back of the card** carries a **QR code**. It contains only one thing:
   the official verification link, e.g.

   ```
   https://ndubcc.pages.dev/verify/vfy_8Kx72mP4qR9…
   ```

   No personal data (phone, email, address, etc.) is stored in the QR.

### 3. Check that your card is genuine / let others verify you

Anyone — you, a club official, an event desk — can verify the card with any
smartphone camera:

1. Open the phone camera and point it at the QR on the **back** of the card.
2. Tap the link that appears. It opens the **official NDUBCC verification page**.
3. Read the result:

   | Screen | Meaning |
   |---|---|
   | ✅ **VERIFIED MEMBER** (green) | The card is authentic and currently active. |
   | ⚠️ **MEMBERSHIP EXPIRED** (orange) | The record exists but the validity date has passed. |
   | ⛔ **CARD REVOKED** (red) | NDUBCC has revoked this card — do not accept/use it. |
   | ⛔ **CARD REPLACED** (red) | A replacement card was issued; this old card is no longer valid. |
   | ❌ **INVALID** (red) | The QR does not match any NDUBCC membership record. |

   For a valid card the page shows: photo, name, NDUB ID, membership (club) ID,
   program, status, and *Valid Until* — nothing else. Contact details and
   application documents are **never** shown publicly.

4. There is no way to verify a card "by hand" — the token is unique to each
   printed card and lives only in its QR. If you can't scan the QR, ask the
   club office to check the card from the admin dashboard.

### 4. If your card is lost or stolen

1. Report the loss **immediately** to the Moderator's Office
   (see the contact info printed on the card back).
2. The admin will **revoke** the lost card — its QR instantly stops verifying,
   even though the physical card is still out there.
3. Request a replacement (a specified fee may apply, per club policy).
4. The admin issues a **replacement**: you get a new card with a new QR that
   verifies as **ACTIVE**. The old card will always show *CARD REPLACED* if
   someone scans it.
5. When your membership expires :
- Membership validity is tied to your **admission year**: a student belongs
to NDUB for **4 years**, so the countdown starts from the year you were
admitted in (typed on the join form). The expiry is ALWAYS **31 December**
of (admission year + 4) — the semester part (Spring/Fall) does not matter:

  | Admission semester | Membership valid until |
  |---|---|
  | Fall-22 (admitted 2022) | **31 December 2026** |
  | Spring-26 (admitted 2026) | **31 December 2030** |

- After that date the verification page shows **MEMBERSHIP EXPIRED**.
- Contact the club to renew. The admin can then restore/reactivate your
card or issue a new one.

---

## 🛠️ For Admins

**Prerequisites:** an admin account with NDUB domain email, and the
membership management permission. Log in at
[`/admin/login.html`](https://ndubcc.pages.dev/admin/login.html).

### 1. Approve the membership application

1. Go to **Admin → Membership**.
2. Open the **Pending** tab and review the application (🔍 button shows all
   details, files, photo, signature).
3. Click **Approve**. A **Club ID** (`CC…`) is assigned automatically.
4. The applicant now moves to the **Approved** tab and can receive an ID card.

### 2. Generate the ID card

1. Go to **Admin → Membership → Approved** and click **ID Card**
   (or open **Admin → ID Cards** and pick the member from the list).
   Both open the ID-card workspace at `/admin/bulk-idcard.html`.
2. The card preview loads automatically:
   - **Front:** photo, name, program, NDUB ID, club ID, moderator signature.
   - **Back:** notes, contact info, the **verification QR** — generated
     automatically from the member's secure verification URL — and the
     member's **Club ID printed directly under the QR**, so the card can be
     identified by eye as well as by scan. You do not create the QR yourself.
3. The status line under the card shows the membership ID and the current
   verification state (e.g. `active`). First generation creates the card's
   verification credential and marks the card as **generated** when printed.

### 3. Frame the photo

1. With a member loaded, the **Photo framing** panel appears on the left.
2. **Drag the photo** inside the orange frame to choose the visible part.
3. Use the **zoom slider** (0.5×–3×) to enlarge or shrink.
4. Click **Save** — the framing is stored and reused for reprints.
5. **Reset = undo unsaved edits.** It puts the photo back to the position
   **last saved** for this member (an "unsaved" badge appears while you have
   edits that are not saved yet). Only when the member has **no saved framing
   at all** does Reset return to the centered 1× default — an accidental drag
   never wipes a position you already saved.

### 4. Print / export the card

1. Click **Print Card**.
2. In the browser print dialog choose **Save as PDF** (or a physical printer).
3. The layout is fixed **CR80 size (85.6 mm × 54 mm)**:
   - **Page 1** = card front, **Page 2** = card back (with the QR).
   - Paper size in the dialog should be the default the page sets (90×60 mm);
     print at **100% scale** — do not use "fit to page" or the card will not
     be credit-card sized.
4. Print the PDF on card stock / send it to the printer. The QR is rendered
   at high resolution and stays scannable after normal laser printing.

### 4a. Bulk ID Card Generator (previous members)

Members who joined **before** this web app existed can be added and printed
in bulk from **Admin → Bulk ID Cards** (`/admin/bulk-idcard.html`):

1. Click **Add Member** — a modal opens.
2. Fill in the **Student's Name**, **Program**, **NDUB ID** and **Batch**
   (e.g. `CSE-22`, `cse22` or `22` — the 2-digit year is extracted
   automatically), optionally the **Admission Semester**, and upload the
   member's **photo**.
3. Click **Save & Add Another** to keep entering members one after another,
   or **Save Member** to finish. Every entry is stored in the database as an
   **approved** member with an auto-generated **Club ID**
   (`CC + admission year + expiry year  + batch year + last 5 digits of the NDUB ID`).
4. Tick / untick members in the list to choose which cards to print.
5. For each member, select them in the list and frame the photo exactly like
   in the single generator (drag + zoom + **Save**) — the framing is stored
   per member and reused when printing, and **Reset** always returns to the
   last saved position.
6. Click **Print Selected**. The browser saves **one PDF per selected
   member** (page 1 = front, page 2 = back with the QR **and the member's
   Club ID printed under it**) — 4 selected members produce 4 PDFs. Choose
   **Save as PDF** as the destination and keep the 90×60 mm paper size.

> **Admin → ID Cards** is the single ID-card workspace **and** the bulk
> generator in one page: print one member or many — the same framing,
> preview and PDF pipeline is used for both.

### 4b. Committee ID Card Generator (executive committee)

Committee members get their own portrait CR80 cards from
**Admin → Committee → Generate Committee ID Card**
(`/admin/committee.html#idcard`):

- **Preview** — the front (photo, name, designation, committee number,
  Club ID pill) and the back (verification QR + **Club ID printed under
  it**, contact panel) sit **side by side on desktop**; on phones they
  stack vertically. On narrow laptop windows the pair scales down instead
  of stacking, so the side-by-side orientation is kept at every desktop
  width.
- **Photo (two images per member)** — the committee member has a 1:1
  **website photo** (shown in the site grid / lists) and a **4:3 transparent
  ID-card cut-out** used only on the card. Upload the cut-out in
  **Admin → Committee → Add/Edit Member → ID Card Photo**:
  - **Auto remove background** is ON by default — any clear photo works.
    A self-hosted **Google MediaPipe Selfie Segmenter** (Apache-2.0) runs
    **entirely in your browser**: it detects the person, removes the
    background, soft auto-crops to the person with ~8% padding and uploads a
    transparent PNG. First use downloads the ~250 KB model once (cached
    afterwards). **Nothing is ever uploaded for processing.**
  - Turn the switch **off** when the photo is already a transparent cut-out
    or the original background should stay (the file is then just converted
    to PNG if needed).
  - The **Delete** button next to each photo removes the file from R2 storage
    too (deleting the cut-out also resets that member's photo framing).
- **Photo framing** — same drag / scroll-zoom / slider tools as the
  membership cards. Framing is **saved on the committee member row**
  (Save button), and **Reset restores the last saved position** — not the
  factory default.
- **QR is automatic** — the committee member is matched against the
  approved membership list by **Student ID** (normalized name as fallback).
  The QR encodes that member's verification URL; if no match exists it
  falls back to the club website so a card never prints a dead QR. The
  **Club ID** shown on the front pill and under the QR comes from the same
  match.
- **Print Selected** — tick members, choose the output under **Print
  Settings**: **individual PDFs** (one per member: page 1 front, page 2
  back), **1 interleaved merged PDF** (front + back per member in order) or
  **2 grouped PDFs** (all fronts, then all backs). Pages are exact CR80
  (53.98 × 85.6 mm) with zero margin — print at 100% scale.

> **Reprints are safe:** reopening the generator or reprinting the same card
> does **not** change the QR — the same verification token is reused, so the
> printed QR always matches what's already on the member's card.

### 5. Manage verification from the Membership page

Open **Admin → Membership**. The **Card / Verification** column shows per member:

- **Verification status badge** — `active`, `expired`, `revoked`, `replaced`,
  or `no card yet`
- **Valid until** date
- **Last verified** timestamp and total **scan count**

Actions for approved members:

| Button | Action | Effect |
|---|---|---|
| 🖹 **ID Card** | Open the ID-card workspace for this member | — |
| 📱 **QR (green)** | **View Verification** — opens the public verification page of this card in a new tab | — |
| ⛔ **Ban (red)** | **Revoke Card** — card is marked revoked | The printed QR immediately verifies as *REVOKED*; no reprint needed. |
| ↩️ **Undo (grey)** | **Restore** — reactivate a revoked/replaced card | The card verifies as *ACTIVE* again. |
| 🔁 **Exchange (orange)** | **Issue Replacement** — e.g. lost card, re-print with new QR | The old card's QR becomes permanently *REPLACED* and a modal shows the **new verification URL + QR** to print on the replacement card. |

These controls are **admin-only** — public visitors can never change any
verification state; they can only read it.

### 6. Typical lifecycle

```
Application approved
        │
        ▼
  Generate ID card ──► card printed, QR active until end of the
        │                              4-year admission-year countdown
        │                              (always ends 31 December,
        │                               e.g. Fall-22 admit → 31 Dec 2026)
        │
        ├─ card lost ──► Revoke ─► Issue Replacement ─► new QR active, old QR dead
        │
        ├─ misuse ────► Revoke (restore later if needed)
        │
        └─ countdown ends ─► status shows EXPIRED ─► renew with the member,
                              then Restore or Issue Replacement
```

### 7. Verification data (what the system records)

For every card the system keeps (visible to admins on the Membership page):

- Issued date, valid-until date
- Revoked / replaced timestamps
- Last verification time and how many times the QR was scanned
  (only the counter is stored — no visitor identity data is collected)

---

## ❓ FAQ

**Does the QR contain my personal data?**
No. It contains only the verification URL with a random token. All information
shown on the verification page comes from the club's database at scan time.

**Someone scanned my card — does that change its status?**
No. Scanning only *reads* the state. Only admins can change it.

**Can a member fake a verification page?**
No. The result always comes from the NDUBCC server; the page clearly states
it is the official NDUBCC verification. Anything else is not authentic.

**How long is my membership valid?**
Four years counted from your **admission year** on the join form — the same
time you spend as an NDUB student. Membership always ends on **31 December**
of (admission year + 4).

**I printed a card before a website update — does the QR still work?**
Yes. Verification tokens are permanent for the card's lifetime; normal website
updates do not invalidate printed cards.

**The photo on the verification page is missing.**
The photo appears only while the card is **active** and only if the member
uploaded one. Expired/revoked cards show no photo.

---

## 🔧 Notes for developers / deployment

- Verification table: `membership_verifications` (D1) — see
  `schema.sql` / `migrations/2026-09-21-membership-verifications.sql`.
- Public API: `GET /api/verify/<token>`; page route `/verify/<token>`
  (rewritten by `functions/_middleware.js`).
- Admin API: `GET /api/admin/membership/:id/idcard`,
  `POST /api/admin/membership/:id/verification` (`revoke` / `restore` / `replace`).
- Environment variables (see `wrangler.toml` + README):
  `PUBLIC_BASE_URL`, `IDCARD_VALID_YEARS=4` (membership lifetime in years;
  expiry is always 31 December of admission year + 4 when a semester is
  parsed, otherwise counted from the issue date), and the secret `IDCARD_SECRET`
  (set with `npx wrangler pages secret put IDCARD_SECRET --project-name ndubcc`).
- Validity rule: `validUntilFromSemester()` in `functions/api/[[path]].js` —
  always expires 31 December of (admission year + `IDCARD_VALID_YEARS`);
  unparsable/legacy semester values fall back to issue date + `IDCARD_VALID_YEARS`.
- One-time production migration:

  ```bash
  npx wrangler d1 execute ndubcc-db --remote --file=migrations/2026-09-21-membership-verifications.sql
  ```
