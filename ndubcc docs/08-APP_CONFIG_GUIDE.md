# Backend App_Config Table & Gmail OAuth

Everything about the D1 `app_config` table: what it stores, why it exists,
how the Gmail token flow works, and the step-by-step procedures to set up,
reconnect, rotate or revoke the club's automated email sending.

> **Golden rule:** the client secret, refresh token and encryption key never
> go into chat, email, issues or commits. They live only in Cloudflare
> secrets (or the local gitignored `.dev.vars`).

---

## 1. What is `app_config`?

A tiny **server-side key/value settings store** — one row per setting:

```sql
CREATE TABLE IF NOT EXISTS app_config (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

It exists because some settings must live **on the server**, but not
everything belongs in Worker secrets (which code cannot write at runtime).
Anything the running app needs to *store itself* goes here. Per
`schema.sql`, it deliberately holds **no plaintext secrets**.

### What lives in it

| Key | What it is | Lifetime |
|---|---|---|
| `gmail_refresh_token` | The **Gmail OAuth refresh token** — permission to send email as the club account. Stored **AES-GCM encrypted** (`v1.<iv>.<ciphertext>`) using the `GMAIL_ENCRYPTION_KEY` secret. | Until an admin hits **Disconnect** or reconnects with a new Google account |
| `gmail_oauth_state` | A random **CSRF nonce** created when you click "Connect Gmail", verified when Google redirects back. | Seconds — deleted the moment the callback validates it |
| `pwreset:<token>` | Short-lived password-reset tokens issued after a correct OTP (10-min expiry, swept automatically). | 10 minutes |

The "2 tokens" you may see in the table are the Gmail pair:
`gmail_refresh_token` (the real credential) and `gmail_oauth_state`
(a throwaway nonce).

**Note:** there is a *third possible* copy of the refresh token that is
**not** in the DB — the `GMAIL_OAUTH_REFRESH_TOKEN` Worker secret, used as
an ops-rotation fallback. `functions/lib/gmail.js` prefers the secret if
present, otherwise falls back to the D1 row (`GET /api/admin/email/status`
reports this as `connected_via: 'worker-secret'` vs `'database'`).

---

## 2. How the Gmail token flow works

1. **Connect** (super admin, Email Settings → Connect Gmail):
   - App generates a `state` nonce → stored in `app_config`.
   - Browser is redirected to Google's consent screen.
   - Google calls back with `?code&state`.
   - State is checked and **deleted**.
   - The code is exchanged for a refresh token (offline access).
   - Token is AES-GCM encrypted and **upserted** into `app_config`
     (`ON CONFLICT(key) DO UPDATE`), with a `gmail_connected` entry in
     `security_log`.
2. **Send** (any automated email: membership confirmed, RSVP
   confirmed/rejected, forgot-password OTP):
   - `refreshAccessToken()` reads the row, **decrypts** it with
     `GMAIL_ENCRYPTION_KEY`, and exchanges it for a ~1h access token.
   - The access token is cached in-memory for the isolate's lifetime
     (refreshed 60 s early) so bursts of emails don't hit Google repeatedly.
3. **Disconnect** simply `DELETE`s the `gmail_refresh_token` row.

---

## 3. Why it's important

That one row (`gmail_refresh_token`) **is** the club's email authorization.
Without it, nothing automated can send:

- Membership welcome emails (Club ID + QR)
- Event confirmations / rejections / refund notices
- The admin forgot-password OTP flow (which itself *uses* Gmail)

It is also the correct place security-wise: the plaintext token never
touches the DB, the repo, or any API response.

---

## 4. What happens if rows are deleted

**`gmail_refresh_token` deleted:**
- Every email attempt fails immediately with
  `"Gmail is not authorized (no refresh token — connect in Email Settings)"`.
- `GET /api/admin/email/status` flips to `connected: false`.
- **Nothing else breaks** — no other table references it, no data is lost.
  Members, RSVPs and `email_log` history are untouched.
- **Recovery is self-service:** super admin → Email Settings →
  **Connect Gmail** → consent → fresh encrypted token stored → send a test
  email.

**`gmail_oauth_state` deleted (or missing at callback time):** the callback
rejects with "Invalid state" — just start the connect flow again. Normally
the system deletes it itself after a successful callback, so an absent row
is its normal state.

**`pwreset:<token>` deleted mid-reset:** that admin's reset session dies
("Reset session expired — request a new code"); they simply request a new
OTP. No lockout, no security issue.

**Related gotcha:** changing the `GMAIL_ENCRYPTION_KEY` secret has the same
effect as deleting the row — the stored ciphertext can no longer be
decrypted (`decryptStoredToken` returns `null` → same "not authorized"
error). Keep that key stable, or reconnect after rotating it.

**Bottom line:** deleting from `app_config` is safe and recoverable by
design — worst case is "emails stop until an admin reconnects Gmail,"
never data corruption.

---

## 5. Initial setup

The complete first-time Google Cloud, OAuth client, Cloudflare secrets,
connection and send-test walkthrough is maintained in
[`10-NDUBCC_Gmail_API_Google_OAuth_Setup.md`](10-NDUBCC_Gmail_API_Google_OAuth_Setup.md).
Use that guide for initial setup; this document focuses on where runtime
credentials live and how to recover or change them safely.

---

## 6. Reconnect procedures

### 6.1 Sending fails with `invalid_grant`

Refresh tokens can expire when: the app is in testing mode (7-day tokens),
the Google account password changes, or the grant is revoked.

1. Verify in Email Settings that the status shows disconnected/invalid.
2. **Connect Gmail** again, approve access, then **Send a test email**.
3. If this is the external app's Testing-mode 7-day expiry, follow § 6.2:
   publish the OAuth app and then authorize a fresh token.

### 6.2 Publish the OAuth app for production (remove the 7-day Testing limit)

**This is separate from publishing the website.** Deploying the site to its
production hostname does not change the Google OAuth consent app's publishing
status. Google issues refresh tokens that expire after 7 days when an app has
an **External** audience and is still in **Testing** (except apps requesting
only basic profile scopes, which this app does not). The app requests
`gmail.send`, which Google classifies as a **sensitive** Gmail scope.

Use the Google Cloud project that owns the OAuth client configured in
Cloudflare (`GMAIL_OAUTH_CLIENT_ID` / `GMAIL_OAUTH_CLIENT_SECRET`). In Google
Cloud Console:

1. Select the correct Cloud project, then open **Google Auth Platform**.
   Review **Branding**, **Audience**, and **Data Access** (some console
   versions show the older **OAuth consent screen** labels).
2. In **Branding**, complete and verify the app details Google requests:
   app name, user-support and developer contact emails, app homepage, privacy
   policy, and authorized domains. Use public pages on the real website domain
   where required by the console; the homepage/privacy-policy links must be
   accessible to reviewers and users.
3. In **Data Access**, keep the requested permissions to the minimum the
   site actually uses: `https://www.googleapis.com/auth/gmail.send`. Do not
   add broader Gmail scopes such as `gmail.modify` or `mail.google.com/`.
4. In **Audience**, keep the user type **External** for a personal Gmail
   sender account. Confirm the club sender can authorize the app. **Test users
   apply while the app is in Testing**; production publishing removes the
   test-user-only restriction.
5. In **Clients**, open the existing **Web application** OAuth client and
   verify its **Authorized redirect URIs** include the exact live callback:

   ```text
   https://ndubcc.pages.dev/api/admin/email/google/callback
   ```

   Add the callback for the final custom hostname too, if the site uses one;
   it must match exactly, including HTTPS, path, and spelling. Keep the local
   callback only if needed for development. Do not replace the live callback
   with a homepage URL.
6. From **Audience**, click **Publish app** / move the publishing status from
   **Testing** to **In production**, and confirm the change. Follow the
   console's prompts. This changes the OAuth app status; it does not deploy
   website code, alter Cloudflare Pages settings, or require a code change.
7. Complete Google's OAuth verification process if the console requires it
   or if you are making the app available for public use. Google classifies
   `gmail.send` as **sensitive**, so public apps using it need additional OAuth
   verification. Use **Prepare for Verification** and submit the requested
   app information, a clear justification for sending email, and the demo
   material Google asks for. Publishing status and verification are distinct:
   moving to production removes the Testing-mode 7-day rule, but does not by
   itself mean the app has passed verification or remove every warning or
   restriction. Follow the status shown in the Google console.

**Then issue a fresh token:** after the OAuth app is in production, sign in as
a super admin → **My Account → Email Settings → Disconnect**, then **Connect
Gmail** and authorize `computerclub.ndub@gmail.com` again. This replaces the
Testing-era grant with a newly issued grant under the production app status.
The callback stores the new refresh token encrypted in D1 `app_config`; it is
never copied into a Cloudflare secret or the repository. Keep
`GMAIL_ENCRYPTION_KEY` unchanged. Finish with **Send a test email** and confirm
it arrives from the club address. No website deployment is needed solely for
this change when the existing OAuth client and callback remain the same.

Google recommends separate Cloud projects for development/testing and
production in some release setups. That is optional for this existing
single-sender deployment; if you choose a new production project/client,
enable Gmail API and configure its consent screen and exact callback there,
then update the production Cloudflare Pages `GMAIL_OAUTH_CLIENT_ID` and
`GMAIL_OAUTH_CLIENT_SECRET` to the new client's values before reconnecting.
Keep the existing encryption key stable. A new client does not reuse the old
client's refresh token, so reconnect and test after switching.

**A production refresh token is not literally permanent.** Google can still
invalidate it if the user revokes access, it is unused for six months, the
Google account password changes (refresh tokens with Gmail scopes can be
invalidated), account/client token limits are exceeded, or an account policy
requires reauthorization. The application must continue to handle
`invalid_grant` and allow an admin to reconnect. Avoid repeatedly authorizing
new tokens unnecessarily.

### 6.3 Rotating credentials (client secret / encryption key)

1. Update the Cloudflare secret(s) using the instructions in
   [`10-NDUBCC_Gmail_API_Google_OAuth_Setup.md`](10-NDUBCC_Gmail_API_Google_OAuth_Setup.md)
   — `GMAIL_OAUTH_CLIENT_SECRET` and/or `GMAIL_ENCRYPTION_KEY`.
2. Disconnect and reconnect Gmail in Email Settings. A rotated client
   secret invalidates the old refresh token; changing the encryption key
   also makes the stored ciphertext unreadable.
3. ⚠️ If you rotate **`GMAIL_ENCRYPTION_KEY`**, the old stored ciphertext
   can no longer be decrypted — reconnecting is mandatory, not optional.

### 6.4 Changing the club sender mailbox

The sender migration checklist, including the required refresh-token
replacement and code references to update, is maintained in
[`09-EMAIL_SYSTEM.md`](09-EMAIL_SYSTEM.md#changing-the-club-sender-email) so
there is one authoritative set of mailbox-change instructions.

### 6.5 Full revoke (e.g. compromised)

1. Google Account → Security → Third-party access → remove the NDUBCC app.
2. Then optionally **Disconnect** in Email Settings.

Sending stops immediately (`invalid_grant` / "no refresh token" errors)
until reconnected.

---

## 7. Quick reference

| Situation | Symptom | Fix |
|---|---|---|
| Token row deleted | `Gmail is not authorized (no refresh token …)` | Reconnect in Email Settings |
| Token expired / revoked | `invalid_grant` errors | Reconnect; for 7-day expiry, publish the OAuth app and reauthorize (§ 6.2) |
| Encryption key rotated | Same "not authorized" error (decryption fails) | Reconnect in Email Settings |
| Client secret rotated | `invalid_grant` / token refresh HTTP 4xx | Update the secret and reconnect |
| Mailbox changed | `From address must match the authenticated user` | Follow [`09-EMAIL_SYSTEM.md`](09-EMAIL_SYSTEM.md#changing-the-club-sender-email) |
| Connect fails with `invalid_grant` | Code already used / expired | Click Connect Gmail again (code is single-use) |
| State mismatch at callback | "Invalid state" page | Start the connect flow again |

## Reference

- [OAuth 2.0 for web-server applications](https://developers.google.com/identity/protocols/oauth2/web-server)
- [Google OAuth refresh-token expiration](https://developers.google.com/identity/protocols/oauth2#expiration)
- [Google's OAuth app verification process](https://support.google.com/cloud/answer/13461325)
- [Gmail API scopes and sensitivity classifications](https://developers.google.com/workspace/gmail/api/auth/scopes)
- [Gmail API sending guide](https://developers.google.com/workspace/gmail/api/guides/sending)
- `docs/09-EMAIL_SYSTEM.md` — overall email architecture and runtime behavior
- `10-NDUBCC_Gmail_API_Google_OAuth_Setup.md` — canonical first-time setup walkthrough
