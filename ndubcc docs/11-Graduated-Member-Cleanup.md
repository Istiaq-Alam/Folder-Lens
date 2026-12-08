# Graduated Member Cleanup

Automatic, safety-first removal of graduated member records from Cloudflare
D1 and their files from R2. Built 2026-09-30 per `.temp/task.md`.

> **Data safety beats storage savings.** The system can never delete a record
> it cannot *prove* belongs to a graduated member. Membership expiry alone is
> NEVER treated as graduation.

---

## 1. How graduation is determined

The database had no graduation column, so the system adds exactly one:

- **`membership.graduation_year`** — inferred **once, at approval time**,
  from the admission `semester` already on the application:
  `admission year + 4` (the standard 4-year program, the same constant the
  Club ID scheme and the ID-card expiry already use: `IDCARD_VALID_YEARS`).
  - `Fall-22` → admission 2022 → graduation **2026**
  - `Spring-26` → admission 2026 → graduation **2030**
- Unparsable / legacy semesters leave `graduation_year = NULL` — those
  members can **never** be auto-eligible (fail-safe).
- A super admin can set the year manually for legacy rows:
  **Members → open a member → "Mark graduated"** (audited as
  `cleanup_mark_graduated`).

Why this is safe: graduation here means *the inferred program end year has
fully passed* — a fact about the STUDENT's degree, not the club card. An
expired membership (31 Dec of admission+4) and graduation year coincide only
because both derive from admission; the cleanup additionally requires the
whole year to pass **plus** the retention period, and never looks at
`status`/`payment_status`/card expiry as graduation proof.

## 2. Eligibility rule (single source of truth)

`evaluateEligibility(member, cfg)` in `functions/lib/cleanup.js` — the ONLY
place the rule lives, shared by the manual admin run and the weekly cron:

```
skip if cleanup_protected = 1          (manual preservation flag)
skip if cleanup_skipped = 1            (already processed — idempotency)
skip if graduation_year is NULL        (graduation unprovable)
skip if status != 'approved'           (pending/rejected are not graduates)
skip if 31 Dec of graduation year has not fully passed
skip if retention period (90 days) has not passed since that date
otherwise → ELIGIBLE
```

Each run also persists `cleanup_eligible_at` (graduation date + retention)
on scanned rows, so the admin preview can show a retention countdown even
before a member becomes eligible.

## 3. Retention period

`GRADUATED_MEMBER_RETENTION_DAYS` (default **90**). Eligibility date =
31 December of the graduation year + retention days. Configured in
`wrangler.toml` (Pages, for the manual run) and
`workers/cleanup-worker/wrangler.toml` (cron).

## 4. Protected members

**`membership.cleanup_protected`** — set via **Members → member →
"Protect from cleanup"** (super admin only, audited as `cleanup_protect`).
Protected rows are skipped by every automatic path and are never touched by
the manual preview either. Intended for current committee members,
moderators, audit holds and special alumni records. The flag is independent
of `status`/role — it wins over every other condition.

## 5. D1 records touched per member

| Table | Action | Why |
|---|---|---|
| `membership` | **DELETE** | the record being cleaned |
| `membership_verifications` | **DELETE** (explicit, by `membership_ref`) | QR credentials of the member; never rely on FK cascades (legacy tables may lack them) |
| `event_rsvps` | **ANONYMIZE** (`membership_ref=NULL`, email/name/ids/contacts/photo cleared, row kept) | event attendance statistics must survive |
| `event_checkins` | **DETACH** (`membership_ref=NULL`, row kept) | door-scan history + counts survive |
| `email_log` | **ANONYMIZE** (`recipient=''`, row kept) | delivery history shape survives |
| `contact_messages`, `security_log` | untouched | unrelated systems |

## 6. R2 objects deleted

Exactly the keys stored on the member row: `form_key`, `photo_key`,
`signature_key` (typically `members/<CLUB_ID>/...`). Keys are **never
guessed** from an ID.

**Shared-object protection:** before deleting any key, the service checks
whether another `membership` row or any `event_rsvps` row still references
it (member bookings COPY `photo_key` into the RSVP row). A referenced key
is kept and recorded in `cleanup_log.r2_pending`. On any lookup error the
object is **kept** (fail-safe).

## 7. Cron schedule

**Weekly, Mondays 03:00 UTC (09:00 Asia/Dhaka)** —
`workers/cleanup-worker/wrangler.toml`: `crons = ["0 3 * * 1"]`.

Pages Functions cannot register Cron Triggers, so a minimal companion
Worker (`workers/cleanup-worker/`, at the repo root OUTSIDE the Pages
output) owns the schedule and calls the **same shared service**
(`Computer-Club/functions/lib/cleanup.js`, copied into the Worker folder by
`workers/cleanup-worker/build.sh` before deploy). It binds the existing D1
and R2 by ID — no new database or bucket.

## 8. Batch size

`GRADUATED_MEMBER_CLEANUP_BATCH_SIZE` (default **25**, hard cap 50). One
scan queries at most 2000 candidate rows with an explicit column list
(indexed on `cleanup_skipped`/`cleanup_protected`/`status` — no `SELECT *`),
then processes at most one batch per run. A member that fails does not stop
the batch.

## 9. Dry-run configuration

`GRADUATED_MEMBER_CLEANUP_DRY_RUN` — **default `"true"` everywhere.**
Dry runs delete nothing: they evaluate the rule, count what *would* be
deleted (D1 rows per table, R2 keys) and write a `dry_run` audit row. Only
after the dry-run reports (delivered to the admin Messages inbox) look
correct should the var be flipped to `"false"` in
`workers/cleanup-worker/wrangler.toml` and the Worker redeployed.

## 10. Manual cleanup process (admin UI/API)

Super admin only (existing `requireAuth('super_admin')` + security-log
audit; no new auth system):

| Route | Purpose |
|---|---|
| `GET /api/admin/cleanup/preview` | eligible members, retention dates, per-member dependent counts, R2 keys, dry-run flag |
| `POST /api/admin/cleanup/run` `{dry_run?}` | one batch through the shared service (rate-limited 5/10 min); body `{dry_run:true}` forces a preview run |
| `GET /api/admin/cleanup/log` | latest 200 `cleanup_log` audit rows |

Plus per-member controls on the Members page:
**Protect from cleanup** and **Mark graduated** (super admin).
The manual run posts its report to the admin Messages inbox like the cron.

## 11. Failure handling

- **R2 delete fails** → the member's D1 record is **NOT deleted** (the DB
  is the only map of what files exist). `cleanup_log` phase `failed` with
  the pending keys.
- **D1 delete fails after R2 deletions** → phase `failed`/`partial`, the
  audit row records exactly which keys were already removed; a retry only
  re-attempts objects that still exist (deletes are idempotent; missing
  objects are treated as success).
- **Shared R2 key** → phase `partial`: member row deleted, referenced
  object kept (still used elsewhere — nothing dangles).
- One member's failure never aborts the batch; every failure is recorded
  (concise reason, no stack traces).

## 12. Recovery process

- Deletion is irreversible by design — recovery relies on backups:
  `npx wrangler d1 export ndubcc-db --remote --output backup.sql`
  (take one before flipping dry-run off; keep the existing backup routine).
- `cleanup_log` preserves club_id / student_id identifiers so a restore can
  be targeted.
- To re-process a member that was skipped: clear
  `membership.cleanup_skipped` (the flag exists precisely so repeated runs
  never corrupt data).

## 13. How to disable automatic cleanup

Set `GRADUATED_MEMBER_CLEANUP_ENABLED = "false"` in
`workers/cleanup-worker/wrangler.toml` and redeploy the Worker
(`cd workers/cleanup-worker && npx wrangler deploy`). The cron then does
nothing; manual super-admin runs remain available.

## 14. How to verify it is working

1. Weekly **system message** in **Admin → Messages** (purple "System"
   cards): scanned / eligible / cleaned / skipped / failed / R2 + D1 counts.
2. `GET /api/admin/cleanup/log` (or the dry-run preview) for per-member
   audit rows.
3. `security_log` events: `cleanup_run`, `cleanup_protect`,
   `cleanup_mark_graduated`.

## Environment variables

| Var | Default | Meaning |
|---|---|---|
| `GRADUATED_MEMBER_CLEANUP_ENABLED` | `true` | master switch (cron + manual) |
| `GRADUATED_MEMBER_CLEANUP_DRY_RUN` | **`true`** | no deletions while true |
| `GRADUATED_MEMBER_RETENTION_DAYS` | `90` | retention after graduation |
| `GRADUATED_MEMBER_CLEANUP_BATCH_SIZE` | `25` | members per run (cap 50) |

## Deployment

```bash
# 1. Schema (or rely on the API self-heal; migration is the formal path):
npx wrangler d1 execute ndubcc-db --remote --file migrations/2026-09-30-graduated-cleanup.sql

# 2. Deploy the Pages project as usual (API routes + admin UI).

# 3. Deploy the cron Worker (once):
bash workers/cleanup-worker/build.sh && cd workers/cleanup-worker && npx wrangler deploy

# 4. Keep DRY_RUN=true for at least one weekly cycle; verify the reports
#    in Admin → Messages; only then set DRY_RUN=false and redeploy.
```
