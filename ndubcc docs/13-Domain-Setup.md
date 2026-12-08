# Custom Domain setup

This guide connects an NDUB-controlled subdomain (recommended example: `computerclub.ndub.edu.bd`) to the existing Cloudflare Pages project `ndubcc`. It does not register a domain, change DNS, or modify the live site by itself.

> A custom hostname may help if a mobile carrier is having trouble with `ndubcc.pages.dev`; it is not guaranteed to fix a carrier route or Cloudflare network issue. Keep `https://ndubcc.pages.dev` working while testing the new hostname.

## Who needs to do what

- **NDUB domain/DNS administrator:** delegate or create the requested subdomain DNS record, and confirm it is allowed by university policy.
- **Cloudflare Pages administrator:** add the custom hostname to the existing Pages project and verify the deployment/certificate.
- **NDUBCC site maintainer:** update the hostname-dependent app settings and confirm the website and API on mobile data.

The domain registrar and DNS host may be different organizations. Ask NDUB IT who manages the authoritative DNS for `ndub.edu.bd`; purchasing or owning a domain does not automatically grant access to its DNS records.

## Before starting

1. Obtain written approval to use the exact hostname, for example `computerclub.ndub.edu.bd`.
2. Confirm that the Pages project is `ndubcc` and that its existing production hostname `ndubcc.pages.dev` works.
3. Identify who can edit DNS for `ndub.edu.bd` and who can administer the Cloudflare account containing the Pages project.
4. Agree on a test window and retain `ndubcc.pages.dev` as a fallback.
5. Do not share Cloudflare account passwords or OAuth client secrets by email/chat. Give each administrator only the access needed for their part.

## Cloudflare Pages side

1. Sign in to the Cloudflare account that owns the Pages project.
2. Open **Workers & Pages** → select **`ndubcc`** → **Custom domains**.
3. Select **Set up a domain**, enter the approved full hostname (for example `computerclub.ndub.edu.bd`), and continue.
4. Follow the Pages wizard. It will either create the DNS record when the zone is managed in this Cloudflare account, or show that the DNS administrator must create the record externally.
5. If it asks to add a DNS record, copy the exact record values it shows. Do not guess an IP address; Pages normally uses a CNAME target of **`ndubcc.pages.dev`** for this project.
6. Wait until the Pages **Custom domains** screen reports the hostname as active and Cloudflare has issued its TLS certificate. A DNS record alone is not enough: associate the hostname with the Pages project in this screen.
7. Keep the old Pages hostname enabled during rollout. Do not create a redirect from it until the new hostname, APIs, login, and mobile access have all passed testing.

Cloudflare’s Pages documentation warns that manually creating only a CNAME without first associating the custom domain in Pages can cause resolution errors (including 522). Use the Pages dashboard association flow first.

## NDUB DNS / domain-provider side

### Recommended: use a subdomain record only

For an approved hostname such as `computerclub.ndub.edu.bd`, request one record for the label `computerclub`. A normal external-DNS configuration is:

| Type | Name / Host | Target / Content | TTL |
|---|---|---|---|
| CNAME | `computerclub` | `ndubcc.pages.dev` | Auto or the provider default |

Use the exact target shown in the Cloudflare Pages wizard if it differs. Some DNS panels require the full name `computerclub.ndub.edu.bd`; others append `.ndub.edu.bd` automatically.

- If NDUB manages DNS in the **same Cloudflare account** as the Pages project, let the Pages wizard create the record, then have the DNS administrator verify it.
- If NDUB manages DNS **outside** that account, the NDUB DNS administrator should add the CNAME at the current DNS provider after Pages asks for it.
- If NDUB uses another DNS provider, add a standard CNAME there; do not move the whole `ndub.edu.bd` zone to a different DNS provider just for this subdomain.
- Remove or replace only an existing conflicting record for this exact hostname, and only with the DNS administrator’s approval. Do not delete unrelated university records.
- Do not change the parent zone’s nameservers, MX records, email records, or root/apex records for this subdomain setup.
- If Cloudflare reports a certificate/CAA problem, ask NDUB’s DNS administrator to review CAA policy with Cloudflare’s current Pages certificate instructions. Do not remove university CAA records blindly.

### If NDUB IT offers delegated DNS instead

NDUB may delegate a dedicated subdomain to a Cloudflare zone using NS records. This is optional and requires the university DNS administrator and Cloudflare administrator to agree on ownership and operational responsibility. Prefer the single CNAME above when it is supported; do not change authoritative nameservers yourself.

## Application settings to update before announcing the new URL

The app currently has several `ndubcc.pages.dev` assumptions. The code changes should be made and deployed only after NDUB confirms the exact hostname. Keep both hostnames functional during the transition.

1. **Public QR verification links:** change `PUBLIC_BASE_URL` in `Computer-Club/wrangler.toml` / the Cloudflare Pages production environment to `https://computerclub.ndub.edu.bd`. This is used when generating membership QR verification URLs. If setting a production Pages variable in the dashboard, use the appropriate production environment and redeploy. Do not put secrets in `wrangler.toml`.
2. **API CORS allowlist:** add the exact new origin `https://computerclub.ndub.edu.bd` to the allowed origins in `Computer-Club/functions/api/[[path]].js`. Preserve `https://ndubcc.pages.dev` during transition. Do not solve this by allowing every origin (`*`) or reflecting arbitrary `Origin` values.
3. **Admin Google Sign-In:** in Google Cloud Console, edit the OAuth client used by `GOOGLE_CLIENT_ID` and add `https://computerclub.ndub.edu.bd` as an authorized JavaScript origin. Keep the old origin while both URLs are supported. Do not rotate or expose the client secret as part of this step unless it is separately known to be compromised.
4. **Gmail API OAuth callback:** this uses the separate `GMAIL_OAUTH_CLIENT_ID` / `GMAIL_OAUTH_CLIENT_SECRET` configuration. In the Google OAuth client configured for Gmail sending, add the exact URI `https://computerclub.ndub.edu.bd/api/admin/email/google/callback` to its authorized redirect URIs. Keep `https://ndubcc.pages.dev/api/admin/email/google/callback` during transition. Google requires an exact match (scheme, host, path). Do not confuse this Gmail OAuth client with the `GOOGLE_CLIENT_ID` used for admin sign-in.
5. **Canonical and share URLs:** update canonical URLs, Open Graph/Twitter URLs, JSON-LD URLs, `robots.txt`, `sitemap.xml`, email templates/footers, and visible admin/ID-card website labels to the chosen public hostname where appropriate. These references affect search, sharing, and printed/email links; they are not all required for basic page/API routing.
6. **Verify other integrations:** check Google OAuth consent/configuration, CAPTCHA/reCAPTCHA/Turnstile (if configured), any allowed-origin lists, push notification settings, and external callback URLs for exact-host restrictions. Do not change URLs that are intended to remain on another system.

A domain migration can affect OAuth callbacks and QR codes even when pages appear to load. Test those specific flows before making the new hostname the primary public link.

## Validation checklist

Run these after Cloudflare reports the domain active and the application settings have been deployed:

```sh
# DNS lookup (the CNAME may be flattened by a DNS provider)
dig computerclub.ndub.edu.bd CNAME +short

# HTTP/TLS checks
curl -sSI https://computerclub.ndub.edu.bd/
curl -sS -D - -o /dev/null https://computerclub.ndub.edu.bd/api/public/events
curl -sS -D - -o /dev/null https://computerclub.ndub.edu.bd/api/public/committee
curl -sS -D - -o /dev/null https://computerclub.ndub.edu.bd/api/public/highlights

# Unauthenticated admin route should remain protected (expected 401)
curl -i https://computerclub.ndub.edu.bd/api/admin/me
```

Expected results:

- DNS resolves and TLS certificate is valid for the new hostname.
- Homepage and static pages load over HTTPS.
- Public D1-backed feeds return 200 JSON on the custom hostname.
- Unauthenticated `/api/admin/me` returns 401 (or the same unauthenticated result the application currently returns), not admin data.
- `/admin/login.html` loads; authorized Google Sign-In works on the new origin.
- A super-admin can connect Gmail from the new origin and returns to the correct callback.
- A test QR points to the custom hostname and its verification page/API works.
- Test from the affected mobile carrier with VPN disabled, on both the homepage and database-backed pages. Compare with Wi-Fi and the old Pages hostname. Record the date, carrier, hostname, HTTP status/error, and whether each API request completed.
- Repeat after DNS TTL/cache propagation. A browser cache or installed PWA can hide the real network path; test in a private tab or clear only that site’s cached data if necessary.

Do not report the mobile-carrier issue fixed based only on DNS resolution or a desktop test. The relevant evidence is that the same mobile connection can load the new hostname and its `/api/public/*` feeds without VPN.

## Rollback

If the custom hostname fails validation, keep using `https://ndubcc.pages.dev`, fix the failing DNS/certificate/application setting, and retest. Do not remove the old Pages domain or delete DNS records as a first response. If the custom hostname must be detached, remove it through **Workers & Pages → `ndubcc` → Custom domains** and coordinate any associated DNS cleanup with NDUB IT.

## Official Cloudflare references

- [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Cloudflare DNS records](https://developers.cloudflare.com/dns/manage-dns-records/)
- [Cloudflare Pages preview deployments and access controls](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
