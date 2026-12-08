# Gmail API + Google OAuth 2.0 Setup

Complete guide to connect `computerclub.ndub@gmail.com` as the club's automated email sender for the NDUBCC website (Gmail API + Google OAuth 2.0 + Cloudflare Worker/Pages).

**Time:** ~15 minutes. **Who:** one person with access to the club Google account and the Cloudflare dashboard.

> **Never paste the client secret, refresh token or any generated key into chat, email, issues or commits.** Secrets live only in Cloudflare secrets (or the local gitignored `.dev.vars`).

---

## 1. How it works

The Worker uses a Google OAuth **refresh token** to obtain a short-lived access token, then calls the Gmail API to send email from the club account. Students do not sign in with Google and do not authorize anything. This OAuth app is only for sending mail through the club Gmail account; it is not student Google Sign-In.

- **Membership flow:** admin confirms payment → existing ID-card generation → confirmation email is sent to the student's verified email.
- **Event flow:** admin confirms/rejects payment → the event's email template is loaded → the appropriate message is sent to the registration email.


---

## 2. Create / select the Google Cloud project

1. Open <https://console.cloud.google.com/>.
2. Create a project (e.g. `NDUBCC Website`) or select the existing `ndubcc` project (or a project dedicated to this website).
3. Make sure you are working in the intended project before enabling APIs or creating credentials. The OAuth client for email must live in the **same project** where the Gmail API is enabled.

## 3. Enable the Gmail API

1. In the selected project, open **APIs & Services → Library**.
2. Search for **Gmail API**.
3. Open it and click **Enable**.

## 4. Configure the OAuth consent screen

1. Open **Google Auth Platform → OAuth consent screen** (or **APIs & Services → OAuth consent screen**; console wording varies).
2. App name: `NDUB Computer Club`; user-support email and developer contact email: the club email.
3. Audience: **Internal** is not available for personal Gmail accounts — use **External / Testing** and add `computerclub.ndub@gmail.com` as a **test user**.
4. Review Google's publishing and verification requirements. Google may display an unverified-app warning or impose requirements based on the app audience and scopes. Do not blindly bypass warnings. With only the `gmail.send` scope and testing mode, no verification survey is required for the club's own use.

## 5. Scopes — minimum only

The implementation requests exactly one scope:

```text
https://www.googleapis.com/auth/gmail.send
```

This grants permission to send mail only. No broader mailbox access (such as `https://mail.google.com/`) is requested or needed, and should not be requested unless the implementation has a documented need.

## 6. Create the OAuth client (Web application)

A **Web application** client is required because the site runs a server-side callback route.

1. **Google Auth Platform → Clients → Create client → Web application** (or **APIs & Services → Credentials → Create OAuth client ID**).
2. **Authorized redirect URIs** — add BOTH (Google requires an exact match; copy the exact callback route from the implementation):

```text
https://ndubcc.pages.dev/api/admin/email/google/callback
http://localhost:8788/api/admin/email/google/callback
```

3. Save the **Client ID** and **Client Secret** — you will add them as secrets in the next step. Values never go into the repository, frontend code, or a public issue.

## 7. Add the credentials as Cloudflare secrets

From the `Computer-Club/` directory:

```bash
npx wrangler pages secret put GMAIL_OAUTH_CLIENT_ID     --project-name ndubcc
npx wrangler pages secret put GMAIL_OAUTH_CLIENT_SECRET --project-name ndubcc
npx wrangler pages secret put GMAIL_ENCRYPTION_KEY      --project-name ndubcc
npx wrangler pages secret put GMAIL_FROM_EMAIL          --project-name ndubcc
npx wrangler pages secret put GMAIL_FROM_NAME           --project-name ndubcc
```

Enter each value when prompted.

| Secret | Value |
|---|---|
| `GMAIL_OAUTH_CLIENT_ID` | the client ID from step 6 |
| `GMAIL_OAUTH_CLIENT_SECRET` | the client secret from step 6 |
| `GMAIL_ENCRYPTION_KEY` | any long random string (encrypts the refresh token at rest) — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `GMAIL_FROM_EMAIL` | `computerclub.ndub@gmail.com` |
| `GMAIL_FROM_NAME` | `NDUB Computer Club` |

**Local development:** copy `Computer-Club/.dev.vars.example` to `Computer-Club/.dev.vars` (already gitignored) and fill the same values. Confirm that the local secrets file is in `.gitignore`; never commit real values.

**Notes:**

- The sender name/address are non-sensitive and an implementation may keep them in ordinary variables, but credentials must never be exposed to the browser.
- An earlier, more generic version of this guide used the names `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `GOOGLE_REFRESH_TOKEN` (with `npx wrangler secret put`) and had you capture the refresh token manually. The current implementation instead uses the `GMAIL_*` names above and obtains/stores the refresh token itself during [Section 8](#8-connect-the-account-one-click), so no `GOOGLE_REFRESH_TOKEN` secret is needed. Use the names the repository's code actually reads.

## 8. Connect the account (one click)

1. Sign in to the admin dashboard as a **super admin** → **My Account**.
2. **Email Settings → Connect Gmail**.
3. Google opens → sign in as `computerclub.ndub@gmail.com`.
4. The consent screen shows **only** "Send email on your behalf" (`gmail.send`). Confirm the permission is limited to sending email, then approve it.
5. You land back on a "Gmail connected ✅" page. The Worker exchanged the code for a **refresh token** (offline access) and stored it AES-GCM-encrypted in the database. The token is never displayed or logged.

A refresh token is a sensitive credential — do not paste it into any chat, email, or Git.

**Troubleshooting**

- `invalid_grant` during connect: the authorization code is single-use — click **Connect Gmail** again.
- No consent screen appears / no refresh token returned: remove the existing grant (see [Section 12](#12-revoking--rotating-access)) and connect again so Google re-issues a refresh token (`prompt=consent` and offline access are already sent by the implementation).

## 9. Test before enabling real triggers

Only connect the email service to payment-confirmation actions after the basic test passes.

### 9.1 Basic test email

**Email Settings → Send a test email** (super admin) sends a sample membership email (Club ID + QR) through the exact production code path. Verify:

- token refresh succeeds
- Gmail API accepts the message
- the message arrives at a test inbox
- the sender is `computerclub.ndub@gmail.com`
- HTML and plain-text parts render and are readable
- the QR image displays

### 9.2 Membership flow

Use a test application and verify:

1. Approve a test member → mark the fee **PAID** (admin confirms payment).
2. The existing ID-card generator runs unchanged (open the **ID Card** generator and print once).
3. The generated ID card (PDF/QR) is available.
4. The confirmation email with Club ID + QR arrives at the student's verified email.
5. The content is the correct student's ID card.
6. Printing again / repeating the confirmation request must **NOT** resend or create another automatic email.
7. If email fails, payment stays confirmed and the admin can retry.

### 9.3 Event flow

1. Configure the event's email content (**Events → Manage → Registration Emails**): confirmation and rejection subjects/bodies in the admin email editor.
2. Register a test member + guest (test both member and non-member RSVP registrations).
3. Tick the payment → confirmation email arrives; **Reject** → rejection email arrives.

Verify that:

- confirmation uses the event's confirmation template; rejection uses the event's rejection template
- variables such as `{{student_name}}` and `{{event_name}}` render from server-validated records
- two events can have different content
- undoing a payment tick does **NOT** resend on re-tick
- email failure does not reverse the admin's payment decision
- resend is admin-only and recorded

## 10. Testing / publishing / verification notes

- While the consent screen is in **Testing**, only added test users can authorize, and Google may show an "unverified app" screen — expected for the club's own account; review (not bypass) it.
- Refresh tokens can expire when: the app is in testing mode (7-day tokens), the password changes, or the grant is revoked.
- If sending starts failing with `invalid_grant`, reconnect ([Section 8](#8-connect-the-account-one-click)) and consider **Publishing** the app in the consent screen for stable tokens.

## 11. Security checklist

- [ ] Gmail API enabled in the correct Cloud project
- [ ] OAuth scope limited to `gmail.send`
- [ ] `computerclub.ndub@gmail.com` authorized
- [ ] offline access/refresh token configured
- [ ] client secret and refresh token stored securely (Cloudflare secrets / encrypted in DB)
- [ ] local secret files ignored by Git
- [ ] no credentials in frontend bundles or API responses
- [ ] admin-only template editing and resend
- [ ] template HTML sanitized and variables escaped
- [ ] duplicate automatic sends guarded
- [ ] email failure does not undo payment/registration decisions
- [ ] logs do not contain tokens or sensitive message bodies

## 12. Revoking / rotating access

- **Revoke:** Google Account → Security → Third-party access → remove the NDUBCC app; then optionally **Disconnect** in Email Settings. Do this if the club no longer wants the application to send email, or if credentials are exposed.
- **Rotate credentials:** create/recreate the OAuth client credentials, update the Cloudflare secrets ([Section 7](#7-add-the-credentials-as-cloudflare-secrets)), reconnect ([Section 8](#8-connect-the-account-one-click)), and redeploy/restart as required by the project's deployment process. Old refresh tokens die with the client secret.
- **Club mailbox moves to a new address:** follow the **Changing the club sender email** section in `09-EMAIL_SYSTEM.md` — updating `GMAIL_FROM_EMAIL` alone is not enough; the refresh token must be re-issued by connecting the new account ([Section 8](#8-connect-the-account-one-click)).

## 13. Reference

- [OAuth 2.0 for web-server applications](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Gmail API authorization and scopes](https://developers.google.com/workspace/gmail/api/auth/scopes)
- [Gmail API sending guide](https://developers.google.com/workspace/gmail/api/guides/sending)
