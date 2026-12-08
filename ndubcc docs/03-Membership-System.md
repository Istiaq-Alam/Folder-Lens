# NDUBCC Membership System

This guide explains how an application becomes an approved membership, how the
system assigns a Club ID, and how the membership fee, ID card and public QR
verification fit together.

## Membership lifecycle

```text
Join Now form → Pending application → admin review → Approved + Club ID
                                            └────→ Rejected
Approved + first ID-card issuance → verification QR credential
Fee marked paid + card credential → one membership confirmation email
```

Applicants sign in through Google on **Join Now** and submit their name, NDUB
email, Student ID, program, admission semester/batch, registration PDF, photo
and signature. The browser sends the Google ID token with the application; the
server verifies Google's signature and token claims and requires the verified
NDUB email to match the application email. The token is used for this check and
is not stored. The application is stored with `pending` status; uploaded files
are kept in R2 and linked from the membership record. Admins review applications
from **Admin → Membership** (`/admin/membership.html`). The **Pending** tab is
the review queue; the **All**, **Approved** and **Rejected** tabs show the
other status subsets.

![Admin Membership page showing the application list and status tabs](screenshots/membership.png)

### Review and decide

1. Open the Pending tab and inspect the applicant, Student ID, uploaded files,
   fee state and any existing card/verification status.
2. Open an application to inspect its full details and uploaded documents.
3. Approve a valid applicant or reject the application. Approval creates the
   member's Club ID; rejection leaves no active membership credential.
4. Mark the fee **PAID** only after the offline payment has been received and
   checked. The action is audited with the admin identity and timestamp. The
   payment toggle is separate from application approval.
5. Export the member list as **CSV** or **XLSX** when a complete list is needed.
   Both files use these columns in order: **Member Name**, **Student ID**,
   **Club ID**, **Batch**, **NDUB Mail**, **Phone number**, **Admitted
   Semester**, **ID card Status**, **created_at**. Rows are sorted by batch
   ascending, then Student ID ascending. Export access is permission-gated;
   executive downloads require password confirmation and are audited.

## Club ID format

Club IDs are deterministic identifiers derived from the NDUB Student ID,
admission semester and batch:

```text
CC + admission year (2 digits) + expiry year (2 digits)
   + batch year (2 digits) + final 5 digits of Student ID
```

For example, a member admitted in Fall 2022, in batch CSE-20, with a Student ID
ending in `10005` receives `CC22262010005`: admission year `22`, membership
expiry year `26`, batch year `20`, and Student ID suffix `10005`. Membership
expires on **31 December of the fourth year after admission**. Batch formats
such as `CSE-22`, `cse22`, `CSE 22` and `22` normalize to the same batch year.
The generated value is stable for an application; it is not based on the
current date. For older rows with no parseable semester, the batch year is used
as the admission-year fallback.

The Club ID is a convenient public membership identifier, not a password or
verification secret. Event RSVP validates a member's Club ID together with
their NDUB email; the QR verification token is a separate random credential.

## Fee and membership confirmation email

Membership fees are recorded as **PAID/UNPAID** in the admin list after the
club receives payment offline. When an approved member has both a paid fee and
an issued ID-card verification credential, the system sends one confirmation
email containing their Club ID, validity date and an inline QR for the same
verification URL printed on the card. It does not attach the card PDF: card
layout/printing happens in the admin browser. The email status and permitted
resend action appear in the Membership table.

![Membership confirmation email preview with Club ID and QR](screenshots/membership-email-check.png)

See [`09-EMAIL_SYSTEM.md`](09-EMAIL_SYSTEM.md) for delivery triggers, retry
behavior and email templates.

## ID cards and verification

An approved member can receive an ID card from **Admin → Membership → ID Card**
or **Admin → ID Cards**. The card's front identifies the member; the reverse
contains the QR code and Club ID. The QR encodes only an official URL with a
random token—not the member's phone, email, Student ID or other profile data.

The first card issuance creates a verification credential in
`membership_verifications`. Reprints reuse the existing token so they keep
matching the already-printed card. An explicit replacement creates a new
credential and invalidates the old QR as `replaced`; revocation and restoration
are admin actions. Anyone scanning the QR visits the public NDUBCC verification
page, which checks the token against the server-side record and shows a status
such as **VERIFIED MEMBER**, **MEMBERSHIP EXPIRED**, **CARD REVOKED**,
**CARD REPLACED** or **INVALID**. Only limited member identity and validity
information is displayed; contact information and uploaded application files
remain private.

![Public NDUBCC ID-card verification result page](screenshots/pg-16-id-verify.png)

For the card-generation steps, photo framing, printing, validity rules, and
revoke/restore/replace procedures, see the illustrated
[ID Card & QR Verification guide](04-IDCard-Generator.md).

## Data and access boundaries

- Membership email ownership is checked server-side using the submitted
  Google ID token; browser-side decoding is only for display and form flow.
- Membership records live in D1; uploaded registration files, photos and
  signatures live in R2.
- Verification tokens are stored as a hash and encrypted token material; the
  public verifier resolves a scanned token server-side.
- A QR scan records verification time/count only; it does not identify or
  track the person who scanned it.
- Admin pages and management actions require an authenticated account and the
  corresponding membership permission. Executives may receive a restricted,
  privacy-limited view; they do not automatically receive sensitive file,
  payment or mutation access.
- A graduated-member cleanup process exists separately and is conservative;
  see [`11-Graduated-Member-Cleanup.md`](docs/11-Graduated-Member-Cleanup.md).

## Related guides

- [ID Card & QR Verification](docs/04-IDCard-Generator.md)
- [Event RSVP & Check-in](docs/06-Event-RSVP-Guide.md)
- [Automated Email System](docs/09-EMAIL_SYSTEM.md)
- [Graduated Member Cleanup](docs/11-Graduated-Member-Cleanup.md)
