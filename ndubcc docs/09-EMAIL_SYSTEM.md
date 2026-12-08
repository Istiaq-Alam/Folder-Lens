# NDUBCC Email System

Automated transactional email for the NDUBCC website, sent from
`computerclub.ndub@gmail.com` via the Gmail API. All Google OAuth happens
**server-side** in the Cloudflare Pages Function — students never sign in
with Google or authorize anything.

> If the club mailbox itself ever moves, see
> [Changing the club sender email](#changing-the-club-sender-email) below —
> updating the address is a checklist, not a one-line change.

## Screenshot examples

These screenshots are rendered previews of the actual email layouts. Member
and guest confirmations are separate because they show the applicable Club ID
or Student ID and event details; rejection and OTP previews show the other
transactional message types.

<table style="width:100%; border:0; table-layout:fixed; page-break-inside:auto;">
<tbody>
<tr>
<td style="width:50%; border:0; text-align:center; vertical-align:top; padding:4pt;">
<strong>Membership confirmation</strong><br>
<img src="screenshots/membership-email-check.png" alt="Membership confirmation email with Club ID and verification QR" style="display:block; width:auto; max-width:100%; max-height:85mm; object-fit:contain; margin:5pt auto;">
</td>
<td style="width:50%; border:0; text-align:center; vertical-align:top; padding:4pt;">
<strong>Paid event confirmation</strong><br>
<img src="screenshots/event-email-confirmation.png" alt="Paid event registration confirmation email" style="display:block; width:auto; max-width:100%; max-height:85mm; object-fit:contain; margin:5pt auto;">
</td>
</tr>
<tr>
<td style="width:50%; border:0; text-align:center; vertical-align:top; padding:4pt;">
<strong>Free event confirmation</strong><br>
<img src="screenshots/event-email-confirmation-free.png" alt="Free event registration confirmation email" style="display:block; width:auto; max-width:100%; max-height:85mm; object-fit:contain; margin:5pt auto;">
</td>
<td style="width:50%; border:0; text-align:center; vertical-align:top; padding:4pt;">
<strong>Guest event confirmation</strong><br>
<img src="screenshots/event-email-confirmation-guest.png" alt="Guest event registration confirmation email" style="display:block; width:auto; max-width:100%; max-height:85mm; object-fit:contain; margin:5pt auto;">
</td>
</tr>
<tr>
<td style="width:50%; border:0; text-align:center; vertical-align:top; padding:4pt;">
<strong>Event rejection</strong><br>
<img src="screenshots/event-email-rejection.png" alt="Event registration rejection email" style="display:block; width:auto; max-width:100%; max-height:85mm; object-fit:contain; margin:5pt auto;">
</td>
<td style="width:50%; border:0; text-align:center; vertical-align:top; padding:4pt;">
<strong>Password reset OTP</strong><br>
<img src="screenshots/otp-email.png" alt="Password reset one-time passcode email" style="display:block; width:auto; max-width:100%; max-height:85mm; object-fit:contain; margin:5pt auto;">
</td>
</tr>
</tbody>
</table>

## What sends email (triggers)

| Trigger | Email | Content |
|---|---|---|
| Membership fee marked **PAID** (when card already generated) **or** ID card generated (when fee already paid) | Membership confirmation | Member's **Club ID** + inline **QR code** (same verification URL as the printed card) + validity date |
| Admin **ticks** a registration's payment (check-in page) | Event confirmation | That event's confirmation template (or club default) |
| Admin or **executive** (password-confirmed) clicks **Reject** on a registration | Event rejection | That event's rejection template (or club default) |
| Admin submits **Forgot password** (login page / My Account link) with their NDUB email | Password-reset OTP | Branded **6-digit one-time code**, digit-by-digit; **valid 2 minutes**, single use (email type `password_reset`) |
| Super Admin creates an admin account (Admin Users) | Admin welcome / activation | Login link carrying the 7-day activation token, plus the account's **display role** — the custom role name when one was set, otherwise Admin / Executive / Super Admin (email type `admin_welcome`) |

Key properties:

- **Exactly one automatic email** per member/registration and type.
  Re-printing a card, undoing + re-ticking a payment, or double-submits do
  NOT resend (server-side guard keyed on the business record).
- **Manual resend** is an explicit admin action (envelope/plane icons in
  the admin tables) and is recorded like every attempt.
- **Email failure never reverses the business action** — the payment stays
  confirmed, the rejection stays rejected. The failure is shown in the
  admin UI and can be retried.
- The **ID-card PDF never exists on the server** (cards are printed from
  the admin browser), so the email carries the Club ID + QR instead of a
  PDF. The QR reuses the exact same verification credential as the printed
  card.
- The admin welcome email shows the account's **custom role name** (set by a
  Super Admin) in its subject and role line, falling back to the canonical
  Admin / Executive / Super Admin label when none is set. This is display
  text only — authorization always uses the stored role.

## Architecture

```
functions/lib/gmail.js    OAuth refresh, MIME builder, sender, template
                          rendering + sanitizer, defaults, D1 logging
functions/lib/qr.js       QR matrix (vendored MIT lib) -> PNG data URL
functions/api/[[path]].js triggers + /api/admin/email/* routes
migrations/2026-09-30-email-system.sql
migrations/2026-10-01-remove-email-log-panel.sql  panel-only removal
```

Storage:

- `app_config` — the refresh token, AES-GCM encrypted (`GMAIL_ENCRYPTION_KEY`),
  plus short-lived OAuth state nonces. Plaintext secrets never touch the DB.
- `event_email_templates` — one row per event: confirm/reject subject, HTML
  and plain text. Events never overwrite each other's content.
- `email_log` — one row per attempt: type, ref, recipient, status
  (`pending`/`sent`/`failed`), Gmail message ID, safe error, attempts.
  Full bodies are not stored. **Since 2026-10-01** the Admin → Users viewing
  panel is gone, but the table stays: it powers the send-dedup guards and the
  per-row status badges, and rows older than 90 days are pruned
  automatically (storage stays bounded).

The API also **self-heals** these tables at boot (same pattern as the RSVP
tables), so deploying the code is enough; still run the migration for a
formal production schema.

## API routes (all admin-authenticated)

| Route | Purpose |
|---|---|
| `GET /api/admin/email/status` | connection health (no secrets returned) |
| `GET /api/admin/email/google/start` | build Google consent URL (super admin) |
| `GET /api/admin/email/google/callback` | OAuth redirect target; stores encrypted refresh token |
| `POST /api/admin/email/disconnect` | remove stored token (super admin) |
| `POST /api/admin/email/test-send` | sample email via the production path (super admin) |
| `GET/PUT /api/admin/email/templates/<eventId>` | load/save a event's email content |
| `GET /api/admin/email/defaults` | the raw club default templates (`{{variables}}` intact), no event needed |
| `POST /api/admin/email/templates/<eventId>/preview` | render with sample data |
| `POST /api/admin/email/templates/<eventId>/test-send` | send saved templates to one address (super admin) |
| `POST /api/admin/email/resend` | explicit resend `{type, ref_type, ref_id}` |
| `GET /api/admin/email/latest` / `recent` | status badge / recent-attempt log |

Automatic triggers live on existing routes: `PATCH /api/admin/membership/:id`
(actions `payment` and `edit id_card_status:'generated'`), `POST
/api/admin/events/:id/rsvps/:rid/pay` (confirm) and `POST
/api/admin/events/:id/rsvps/:rid/reject` (admins directly; executives must
confirm their own password — see the check-in guide).

## Editing event email content

**Events → Manage (an event) → Registration Emails** (the same section is in
**Post New Event**): two tabs (payment confirmed / rejected), each with
subject, HTML body and plain-text body.

All three boxes are **prefilled with the club default template**, with its
`{{variables}}` intact — generated by `defaultEventEmailTemplate()`, i.e. the
same builder the real send uses, so the editor can never drift from what is
actually delivered. Edit any box and press **Preview** to see it rendered
with sample data; the preview opens in its own dialog, so closing it leaves
the form and your typing untouched.

Variables:

```
{{student_name}} {{student_email}} {{club_id}} {{event_name}} {{event_date}}
{{event_time}} {{event_venue}} {{event_code}} {{event_url}}
{{event_description}} {{registration_id}} {{pay_fee}} {{pay_channel}}
{{pay_txn}} {{payment_status}} {{club_name}} {{club_email}}
```

Variables are resolved **server-side** from the database record; values are
HTML-escaped; admin HTML is sanitized (scripts, event handlers, iframes,
`url()`/`@import`/`expression()` CSS and unsafe links removed; links
restricted to club sites, `mailto:`, `tel:`). **Inline styles are kept** —
they are what makes a club email look like a club email.

A field is saved only when it differs from the default it was prefilled with,
so an untouched event keeps inheriting the (improving) club default; **clear
a box to send an explicit empty value and go back to that default**. Each
field overrides only itself: a custom subject still gets the default body.
**test-send** is a separate, super-admin-only action.

## Statuses & retries (admin UI)

> 2026-10-01: the **Email Log viewing panel** in Admin → Users (latest 200
> attempts + "Clear log") was removed. Everything else — the per-row status
> badges, resend buttons, dedup guards and the `email_log` table — is
> unchanged; the log now self-prunes after 90 days.

- Membership list: the **Card / Verification** column shows a green
  envelope (sent) or red "not sent" envelope with a send/retry button.
  The status is identical for every role — executives see the same badge
  read-only (no send/retry buttons; those actions are admin-only and the
  API rejects executive resends with 403).
- Check-in page: an **Email** badge inside the payment badge per booking
  with status + resend, and the **Reject** action (🚫) that cancels + emails.
- Ambiguity: a network timeout after Gmail accepts a message can leave the
  outcome unknown — the log records a safe error and admins should check
  the Gmail **Sent folder** before resending (the UI error text says the
  same). The system never claims exactly-once delivery and never auto-retries.

## Data lifecycle

- **RSVP purge deletes the event's custom email templates** together with
  its bookings/check-ins (same handler, same transaction batch) — a reset
  event falls back to the default templates until reconfigured.
- `security_log` grows forever; it is clearable from the Admin Users page
  (super admin + password) and the clear is audit-logged. `email_log` needs
  no manual clear anymore — rows older than 90 days are pruned automatically.

## Deployment

1. Apply `migrations/2026-09-30-email-system.sql` (or deploy; the API
   self-heal creates the same tables).
2. Follow the [Gmail OAuth setup guide](10-NDUBCC_Gmail_API_Google_OAuth_Setup.md)
   for Cloudflare secrets and the Google callback URI.
3. Deploy, then use Email Settings → **Connect Gmail** → **Send a test email**.

## Changing the club sender email

Every automation email is sent **as** the Google account that granted the
`gmail.send` consent — Gmail does not let the API use an arbitrary From
header. Updating `GMAIL_FROM_EMAIL` alone is not enough; replace the stored
authorization too, or Gmail returns a `From address must match the
authenticated user`-type error.

What is bound where:

| Piece | Stored in | On a sender change |
|---|---|---|
| From address / display name | `GMAIL_FROM_EMAIL` / `GMAIL_FROM_NAME` secrets | **Update** to the new mailbox |
| Send authorization (refresh token) | `app_config` key `gmail_refresh_token`, AES-GCM-encrypted with `GMAIL_ENCRYPTION_KEY` | **Re-issue**: disconnect, then reconnect as the new account |
| OAuth client | `GMAIL_OAUTH_CLIENT_ID` / `GMAIL_OAUTH_CLIENT_SECRET` | **Keep** — reusable for any account added as a consent-screen test user |
| Token encryption key | `GMAIL_ENCRYPTION_KEY` | **Keep** — it decrypts the stored token |

Migration checklist (super admin + whoever owns the Google accounts):

1. If the Google app is still in **Testing** mode, add the new address as
   a test user in the OAuth consent screen.
2. Update `GMAIL_FROM_EMAIL` and, if needed, `GMAIL_FROM_NAME` in Cloudflare
   and local `.dev.vars`.
3. In Email Settings, disconnect the old sender, revoke the NDUBCC app
   inside the old Google account, then connect as the new sender. This
   replaces the encrypted refresh token in `app_config`.
4. Send a test email and verify the From address. Then test one membership
   and one event trigger before relying on the new sender.

Notes:

- **Aliases:** a verified *"Send mail as"* alias may allow the old address
  to remain as From without reconnecting. Disconnecting/reconnecting as
  above remains the recommended clean migration.
- **Code spots that hardcode the old address** must be updated in the same
  change (search the repo for `computerclub.ndub@gmail.com`):
  `functions/lib/gmail.js` (last-resort From fallback + default footer tip),
  `functions/api/[[path]].js` (`replyTo` on automatic sends and the
  `{{club_email}}` default in template variables / preview), plus
  display-only site content (`contact.html`, `assets/footer.html`,
  `admin/committee.html`, `admin/bulk-idcard.html`). Until the code spots
  are updated, custom templates using `{{club_email}}` render the old
  address and replies go to the old inbox.
- **Nothing else migrates**: `email_log` rows store no sender address, and
  per-event templates are content only — they keep working untouched.
- The new account inherits the usual constraints: ~500 sends/day and
  7-day refresh tokens while the app stays in Testing mode.

## Known limitations

- Gmail sending limits apply (~500/day for consumer accounts).
- Refresh tokens in testing-mode consent screens can expire after 7 days —
  publish the app or reconnect when `invalid_grant` appears.
- Gmail and D1 cannot share a transaction; the design accepts at-least-once
  **manual** semantics with an idempotent automatic path.
- Executives run the door: they can tick payments, **reject a registration
  (after confirming their own password)**, **confirm a refund (also
  password-attested)** and trigger/resend the confirm / reject / refund
  emails for an event registration. Membership resends stay admin-only.
