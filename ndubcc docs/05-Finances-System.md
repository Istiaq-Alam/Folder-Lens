# Finances System (Club Finance Tracker)

> Added 18 October 2026. A **bookkeeping** module for the club treasurer — it
> records what the club **spends** and derives what the club **earns** from the
> RSVP payment confirmations that already exist. It never moves money and never
> replaces the bKash/Nagad wallets; it is the ledger behind them.

---

## 1. At a glance

| | |
|---|---|
| **Where** | Admin sidebar → **Finances** (`/admin/finances.html`) — between Committee and Highlights |
| **Who** | Admins & Super Admins by default; Executives only with the granular `finances.*` permissions (below) |
| **Income side** | **Never typed in and never stored** — derived live from `event_rsvps` (`pay_confirmed = 1` = confirmed, `pay_channel IS NOT NULL AND pay_confirmed != 1` = pending). A derived income can never contradict the checkout records |
| **Expense side** | `event_expenses` table — per-event or club-wide, 7 categories |
| **Budgets** | `finance_budgets` — combined or per-category plans for a term or single event, with live utilization |
| **Terms** | `club_terms` — semester windows ("Fall 26") that bound every report |
| **Audit** | Every mutation is written to the **Security Log**; edits/deletes/budget changes additionally require the admin's **own password** (SEC-020). Admin emails in audit details display as the saved admin name; password `login_ok` rows intentionally show the login email. |
| **Report** | `GET /api/admin/finances/report.xlsx` — native Excel workbook with Event Money, Expense and Budget worksheets |

![Finances overview — term cards, budget utilization bars and the expenses table](screenshots/fin-01-finances-overview.png)

---

## 2. The screen

The page follows the shared admin shell (topbar, sidebar, themes) and uses
theme tokens for surfaces and text. Its four overview cards reuse the dashboard
stat-card skin hooks and semantic income/pending/expense/net classes, so each
skin supplies its own background treatment, iconography and accent color. Icons
animate subtly on hover/focus; reduced-motion settings disable the animation.
The cards are 4 columns on desktop and a 2 × 2 grid on tablet/phone. Their
compact mobile sizing preserves the same order: confirmed income / pending
income, then expenses / net balance. The rest of the page is also responsive;
finance ledgers become labeled cards instead of requiring horizontal scrolling.

The four cards are **Confirmed income** (sack-dollar icon, approved/income
skin), **Pending income** (hourglass icon, pending skin), **Expenses** (receipt
icon, highlights/expense skin) and **Net balance** (balance-scale icon,
events/net skin). Their desktop cards are at least 104 px tall with 14–16 px
padding; compact phone cards are at least 90 px tall, with smaller icons and
text. The stat-card hooks determine theme-skin colors, rather than hardcoded
finance-specific backgrounds.

### 2.1 Overview tiles

| Tile | Meaning |
|---|---|
| **Confirmed income** | Σ `pay_fee` over `event_rsvps` rows with `pay_confirmed = 1` (not cancelled), inside the selected term. This is the same aggregate the check-in page already shows as *collected* |
| **Pending income** | Money where a `pay_channel` exists but `pay_confirmed != 1` — submitted TrxIDs awaiting the admin tick |
| **Expenses** | Σ all `event_expenses.amount` inside the term, including budget-funded expenses |
| **Net balance** | Confirmed registration income − registration-funded expenses only. Expenses marked **Expense paid from budget** still count against budget utilization, but do not reduce registration-income net again. Unchecked expenses reduce net. |

The expense form's **Expense paid from budget** checkbox records the funding
source. The funding classification appears in the expense ledger and Excel
report. Budget-funded expenses are included in budget utilization/category bars;
non-budget-funded expenses are not charged to a budget. This prevents the same
budget-funded amount from being subtracted from registration income twice.

The term selector (top right) filters **everything** on the page. `Terms`
windows are inclusive ISO dates; events/expenses outside any term window show
only under "(all terms)". Select a term to edit its date window or delete the
term together with its budgets and dated expenses. Deletion requires both valid
dates, no overlapping windows (and complete dates on every other term), a
preview, matching server-side preflight and password confirmation; an ambiguous
or changed scope is blocked. The toolbar keeps the term selector, New term,
icon-only date-edit/delete controls and Export report on one row where space
allows; it shortens labels on very narrow screens.

On phones, the Expenses, Event money and Budget details tables become labeled
record cards instead of requiring horizontal scrolling. The budget table hides
the actions heading while retaining its action buttons.

### 2.2 Budget utilization

Budgets can target a **term/semester** or a **single event**. In either scope,
admins can set one combined total (no category selector) or separate category
budgets. Category budgets render in their category color. A combined budget bar
is segmented by the actual expense categories, with a matching category
legend; segments animate and brighten on hover/focus, and an accessible themed
popover shows category amounts, percentages, spent, remaining (or over-budget)
and total usage. Colors use the active theme plus category colors. Utilization
warns at 90 % and turns red over 100 %. Existing term/category budgets are preserved
by the scope migration. Setting or editing a budget requires the admin password
and is audited; deletion also requires password confirmation and is audited.

### 2.3 Tabs

- **Expenses** — the full expense ledger with edit/delete actions.
- **Event money** — per event: registrations, confirmed income (+ pending
  breakdown), expenses, and the **net** per event.
- **Budget Details** — term/event, total/category, budget, spent, used and budget edit/delete actions (when `finances.budget` is granted).

---

## 3. Recording expenses

![Record expense modal](screenshots/fin-02-record-expense-modal.png)

| Field | Rules |
|---|---|
| Title | required, ≤ 160 chars |
| Amount (BDT) | required, > 0, decimals allowed |
| Date | required; **cannot be in the future** (server-enforced) |
| Category | `venue · prizes · refreshments · merch · transport · media · misc` |
| Source | `cash · bkash · nagad · reimburse` |
| Event | optional — omit for club-wide/general spending |
| Paid by | optional email of who fronted the money |
| Expense paid from budget | optional checkbox; checked expenses count toward the matching event/term budget but do not reduce registration-income net |
| Receipt note | free-text reference ("receipt #A3") — **no file uploads** in v1 |

**Corrections over deletes.** Editing needs the admin's password (the change is
logged with the old → new amount); a **hard delete is the escape hatch**, also
password-confirmed, super-admin friendly and equally audited — the
recommended flow for mistakes is *edit*, so the books shrink silently never.

---

## 4. Permissions (RBAC)

Super Admins always have full access. Executives and Admin accounts with
explicit finance permissions are controlled by the three keys below. An Admin
with no finance keys retains legacy full access; once any finance key is
assigned, the grants constrain that Admin just like an Executive. The keys are
seeded by
[`migrations/2026-10-18-finances.sql`](../Computer-Club/migrations/2026-10-18-finances.sql)
into the `admin_permissions` registry; grant them from **Admin Users**:

| Key | Grants |
|---|---|
| `finances.view` | View all finance information and download the Excel report; no mutation actions |
| `finances.record` | Record, edit and delete expenses (password-confirmed and audited); can download the workbook |
| `finances.budget` | Create/edit/delete budgets and manage terms (password-confirmed and audited); can download the workbook |

Each permission works independently: `finances.view` alone opens the page in
read-only mode (all finance information and the workbook export are available,
but no mutation buttons). `finances.record` grants expense controls;
`finances.budget` grants budget and term controls. Super Admins always pass all
capabilities. Admins without any finance grants retain full legacy access; an
Admin with an explicit finance grant is constrained by the assigned grants.

---

## 5. API surface (all under `/api/admin/finances/…`)

| Route | Method | Notes |
|---|---|---|
| `/overview[?term=<label>]` | GET | One round-trip powering the whole page |
| `/expenses` | POST | Create (validated; future dates rejected) |
| `/expenses/<id>` | PATCH | Edit — **password-confirmed**, audited |
| `/expenses/<id>` | DELETE | Delete — **password-confirmed**, audited |
| `/budgets` | POST | Create/upsert a term/event total or category budget — **password-confirmed**, audited |
| `/budgets/<id>` | PATCH | Edit scope, category and amount — **password-confirmed**, audited |
| `/budgets/<id>` | DELETE | Delete — **password-confirmed**, audited |
| `/terms` | POST | Create a term (unique labels; optionally make it active) |
| `/terms/<label>` | PATCH | Update date window — **password-confirmed**, audited; overlap blocked |
| `/terms/<label>/delete-preview` | GET | Preview budget and expense counts; blocks missing/overlapping windows |
| `/terms/<label>` | DELETE | First request verifies the preview counts and total without deleting; second request confirms the same preview with a password, then atomically deletes term + budgets + dated expenses — audited |
| `/report.xlsx[?term=<label>]` | GET | Excel-compatible workbook (`.xlsx`) with Event Money, Expense and Budget worksheets |

All of them run through `requireAuth` + the shared finance permission gate, so
client-side visibility is only a convenience; API authorization remains
server-side for Executive and finance-scoped Admin accounts.

---

## 6. The Excel workbook

`Export report` downloads a native `.xlsx` workbook with three separate,
filterable worksheets. Numeric counts and money values are stored as numbers;
column headers are bold, the header row stays frozen while scrolling, and each
worksheet includes an autofilter.

| Worksheet | Columns |
|---|---|
| **Event Money** | Event, Date, Registrations, Confirmed income, Pending income, Expenses, Net (budget-funded expense amounts do not reduce registration-income net) |
| **Expense** | Date, Event, Category, Title, Amount, Source, Funding, Paid by, Recorded by, Receipt note |
| **Budget** | Scope, Target, Budget type, Category, Budget, Spent, Used, Budget mode (combined/category breakdown rows included) |

The selected term filters the workbook just like the finance page. Choosing
"(all terms)" exports all available rows. Event expense totals only include
expenses assigned to that event; club-wide expenses remain listed on the Expense
worksheet.

---

## 7. Deployment

1. Apply all finance migrations in order (all are idempotent): base schema and
   permissions; expense idempotency; budget scopes; permission-label update;
   then the expense-funding migration in step 4. The base migration creates
   legacy `club_budgets`; the scope migration creates `finance_budgets` and
   copies the existing term/category rows. The current app uses
   `finance_budgets` after that scope migration.

   **Base finance migration:**

   ```bash
   # production
   npx wrangler d1 execute <database-name> --remote \
     --file=Computer-Club/migrations/2026-10-18-finances.sql
   # local dev
   npx wrangler d1 execute <database-name> --local \
     --file=Computer-Club/migrations/2026-10-18-finances.sql
   ```

   It creates `club_terms`, `event_expenses`, `club_budgets` and seeds the
   three executive permission keys. Apply the follow-up finance idempotency
   migration as well:

   ```bash
   npx wrangler d1 execute <database-name> --remote --file=Computer-Club/migrations/2026-10-18-finance-idempotency.sql
   # local dev: use --local instead of --remote
   ```

   This keeps expense retry tokens out of the visible ledger and removes the
   synthetic `__dedup__` rows created by the earlier implementation.

   Apply the scoped-budget migration after the original finance and idempotency
   migrations. It creates `finance_budgets` and copies all existing term/category
   budgets without discarding their amounts. Run it locally with `--local` and
   remotely with `--remote`:

   ```bash
   npx wrangler d1 execute <database-name> --remote --file=Computer-Club/migrations/2026-10-20-finance-budget-scopes.sql
   ```

   Apply the permission-label migration as well; it updates the existing D1
   registry so Admin Users displays view/export and budget-management labels:

   ```bash
   npx wrangler d1 execute <database-name> --remote --file=Computer-Club/migrations/2026-10-20-finance-view-export-permission.sql
   ```

   The canonical `Computer-Club/schema.sql` includes the permissions registry,
   finance tables, and indexes. Term deletion remains password-confirmed and is
   available to `finances.budget` users.

2. No new bindings, secrets, environment variables or Worker deployments — the
   routes live in the existing Pages Function and the page in the existing
   admin shell (PWA already picks it up: the sidebar lists Finances and the
   admin SW serves the shell for any `/admin/*` route).

3. New accounts receive no finance permissions by default. Grant the `finances.*`
   keys from **Admin Users** (see §4); existing accounts keep their current
   permissions unless an administrator changes them.

4. Apply the expense-funding migration after the finance tables exist; existing
   expense rows default to registration-income funding and retain prior net
   behavior:

   ```bash
   npx wrangler d1 execute <database-name> --remote --file=Computer-Club/migrations/2026-10-21-finance-expense-funding.sql
   # local dev: use --local instead of --remote
   ```

## 8. Related files

| Path | Purpose |
|---|---|
| `Computer-Club/admin/finances.html` | The screen (theme-adaptive, responsive) |
| `Computer-Club/migrations/2026-10-18-finances.sql` | Creates `club_terms`, `event_expenses`, legacy `club_budgets`; seeds finance permissions |
| `Computer-Club/migrations/2026-10-18-finance-idempotency.sql` | Expense retry idempotency and removal of obsolete synthetic rows |
| `Computer-Club/migrations/2026-10-20-finance-budget-scopes.sql` | Creates `finance_budgets`; copies term budgets from `club_budgets` |
| `Computer-Club/migrations/2026-10-20-finance-view-export-permission.sql` | Update existing finance permission labels/descriptions |
| `Computer-Club/migrations/2026-10-21-finance-expense-funding.sql` | Add the expense funding-source flag |
| `Computer-Club/functions/api/[[path]].js` | `/api/admin/finances/**` routes + RBAC |
| `Computer-Club/admin/assets/admin.js` | Sidebar entry + permission labels/labels map |
| `Computer-Club/admin/users.html` | Finances permission checkboxes |
| `tests/test-calendar-and-finances.mjs` | Static + unit QA for this module |



<div class="pagebreak"></div>


# Finance System Admin Manual
> Owner: Treasurer / authorized admins <br>
> Page: `/admin/finances.html` <br>
> API: `/api/admin/finances/**` <br>
> First added: 18 October 2026 <br>
> Companion doc: `docs/05-Finances-System.md` (module design) <br>
> Audience: club treasurer, authorized admins, executives with explicit grants

---

## 1. What this page is

The Finances page is the club treasurer's bookkeeping cockpit.

- It **records club spending** only.
- It **derives club income** from approved event RSVP payment confirmations — income is never typed in here.
- It never moves real money and never replaces the bKash/Nagad wallets. It is the ledger behind them.

Treat the page as a term-scoped finance view: pick a term, and everything on the screen updates to that term's window.

---

## 2. Who can use it

| Account | Default access |
|--------|---------------|
| Super Admin | Full access — view, expense, budget/term, export |
| Admin | Full access if no finance grant is assigned; otherwise limited to whatever finance grants are given |
| Executive | Only what a Super Admin explicitly grants |

Finance is controlled by three permission keys:

- `finances.view` — see all finance information and download the Excel report; no mutation buttons
- `finances.record` — record, edit, and delete expenses; download the workbook
- `finances.budget` — create, edit, and delete budgets and manage terms; download the workbook

The sidebar shows only the area you are permitted to use, but hiding a button is only a convenience: the API still enforces access server-side.

If you need a permission you do not have, ask a Super Admin to adjust your grants in **Admin Users**.

---

## 3. First-time use

1. Sign in to the admin panel.
2. Open **Finances** in the sidebar.
3. If this is your first visit, take the built-in tour (the welcome modal offers it, or press **?** in the topbar). The tour highlights the tiles, term selector, budgets, expense recording, event money, and export.

---

## 4. The screen layout

### 4.1 Header

Across the top you have the page title and one toolbar row:

- **Term selector** — pick a term or `(all terms)`
- **New term** — create a semester label
- **Edit term** — change the dates on the selected term
- **Delete term** — safely remove a term with its dated expenses and budgets
- **Export Excel report** — download the treasurer workbook

The toolbar stays in one row on desktop and collapses to a stacked toolbar on phones. The export button label shortens on very narrow screens.

### 4.2 Overview tiles

Right under the header, four tiles show the term totals:

1. **Confirmed income** — green
2. **Pending income** — amber
3. **Expenses** — red
4. **Net balance** — green/red

On desktop these sit in a four-column row. On phones they use a **2×2 grid** in this order:
```
-------------------------------------
| Confirmed income | Pending income |
|------------------|----------------|
| Expenses         |  Net balance   |
-------------------------------------
```
### 4.3 Budgets panel

Below the tiles is a budgets summary with utilization bars. It opens with **Set budget** when you are allowed to manage budgets. Each bar shows spent vs budget, warns amber at 90%+, and turns red past 100%.

### 4.4 Tabs

The page has three tabs:

- **Expense** — the expense ledger
- **Event Money** — per-event registrations, income, expenses, and net
- **Budget Details** — scoped budgets with spent, used, and edit/delete actions when allowed

---

## 5. Term selector

The term selector is the main filter for the whole page.

1. Open the dropdown.
2. Choose a term like `Fall 26`, or choose `(all terms)`.
3. Everything updates: tiles, budgets, expense list, event money, and export.

**Term windows are inclusive ISO dates.** For example, a term from `2026-08-01` to `2026-12-31` includes both boundary dates.

Records outside every term window appear only under `(all terms)`. That is expected — it means there is spending or income outside the defined semester windows.

The active term is marked in the selector with a bullet.

---

## 6. Overview tiles explained

### 6.1 Confirmed income

This is **derived** from RSVP payment confirmations. It sums the confirmed registration fees for events inside the selected term.

It matches the “collected” figure you already see elsewhere for confirmed payments. It is not entered on this page.

### 6.2 Pending income

This shows money where a payment channel was submitted but the payment has not yet been confirmed. These are transaction IDs waiting for the admin tick.

### 6.3 Expenses

This is the sum of all recorded expenses in the term, including expenses marked **Expense paid from budget**.

### 6.4 Net balance

**Net balance = confirmed registration income − registration-funded expenses.**

Read it carefully:

- Expenses marked **Expense paid from budget** still count against budget utilization.
- They do **not** reduce registration-income net again.
- Only expenses **not** marked as budget-funded reduce net balance.

That keeps the same budget-funded money from being subtracted twice.

---

## 7. Recording an expense

Open **Record expense** to log spending.

### 7.1 Fields

| Field | Notes |
|-------|-------|
| Title | Required, up to 160 characters |
| Amount (BDT) | Required, greater than 0, decimals allowed |
| Date | Required, cannot be in the future (server-enforced) |
| Category | One of the supported categories |
| Source | Payment source used |
| Event | Optional; leave empty for club-wide / general spending |
| Paid by | Optional email of who fronted the money |
| Expense paid from budget | Optional checkbox; marks the expense as budget-funded |
| Receipt note | Optional free-text reference, for example `receipt #A3` |

Categories:

- venue
- prizes
- refreshments
- merch
- transport
- media
- misc

Sources:

- Cash
- bKash
- Nagad
- Reimburse

### 7.2 Expense paid from budget

Use this checkbox when the expense should count toward a term or event budget.

Effects:

- It counts toward **budget utilization** and the gross **Expenses** total.
- It is **excluded** from the **Net balance** deduction.
- It is labeled in the expense ledger and in the Excel report.

If the checkbox is left off, the expense reduces net balance from registration income.

### 7.3 Minimal example

1. Title: `Prize hampers`
2. Amount: `2500`
3. Date: today
4. Category: `prizes`
5. Source: `cash`
6. Event: choose the event if this was for one event, otherwise leave blank
7. Expense paid from budget: check if the club wants it charged to the budget
8. Receipt note: `PM-04`

Then save.

---

## 8. Editing and deleting expenses

Editing and deleting affect money, so they require your password.

### 8.1 Editing

1. Click the edit icon on the expense row.
2. Change what needs changing.
3. Confirm with your password.
4. Save.

The change is logged in the Security Log.

**Important:** when you edit, the funding checkbox keeps its existing value unless you change it explicitly. If you open an expense that was marked as budget-funded, the checkbox stays checked.

### 8.2 Deleting

1. Click the delete icon on the expense row.
2. Read the confirmation text.
3. Confirm with your password.

A hard delete is the escape hatch for mistakes. The recommended daily flow is edit, not delete, so books do not shrink silently.

---

## 9. Event money tab

This tab shows **per event**:

- Registrations
- Confirmed income
- Pending income (shown as a small breakdown under confirmed income when present)
- Expenses
- Net

Net here is per event and uses the same funding rule: only registration-funded expenses reduce that event's net.

This is the door-duty treasurer view: the event you just ran, the money collected, the money spent, and what is left after registration-funded spending.

---

## 10. Budgets

### 10.1 What budgets can target

A budget can target:

- A **term / semester**, or
- A **single event**

### 10.2 Budget types

For any scope, you can create:

- A **combined total** budget — one amount covering all categories
- Separate **category budgets** — one amount per category

Combined budget bars are split by the actual expense categories and show a matching legend. Category budgets show in their category color.

### 10.3 Utilization colors

- Normal: green
- 90% or more: amber with a warning marker
- Over 100%: red

### 10.4 Setting a budget

1. Click **Set budget**.
2. Choose **Term / semester** or **Single event**.
3. If you chose a term, pick the term. If you chose an event, pick the event.
4. Choose **combined total** or **category**.
5. Enter the amount in BDT.
6. Confirm with your password.
7. Save.

### 10.5 Editing a budget

1. Open **Budget Details**.
2. Click the edit icon on the budget row.
3. Change scope, category, or amount as needed.
4. Confirm with your password.
5. Save.

If you try to create a duplicate scope/category combination, the system blocks it and tells you to edit the existing budget instead.

### 10.6 Deleting a budget

1. Click the delete icon on the budget row.
2. Read the confirmation.
3. Confirm with your password.

The delete is logged in the Security Log.

---

## 11. Term management

### 11.1 New term

1. Click **New term**.
2. Enter the label, for example `Fall 26`.
3. Set start and end dates.
4. Optionally make it the active term.
5. Save.

Labels are unique. A duplicate label is rejected.

### 11.2 Editing term dates

1. Select a term in the selector.
2. Click **Edit term**.
3. Change the start and end dates.
4. Confirm with your password.

Date changes change which finance records appear in that term's reports, so confirm carefully.

### 11.3 Deleting a term

Term deletion is more careful than most actions because it removes dated expenses too.

1. Select a term.
2. Click **Delete term**.
3. Read the **delete preview** text. It shows the term's expenses, expense total, and budget count.
4. If the preview says you can delete, confirm with your password.

#### What the server checks before a term delete

- Both start and end dates must be present on the term.
- No other term may have an incomplete date window.
- No date ranges may overlap.
- The delete preview is verified server-side before the final delete.
- The second confirmation is password-protected.

#### Delete preview modal wording

The delete-term button opens a modal that summarizes what will be removed, for example:

> Permanently delete term "Fall 26", its 3 budgets, and 12 dated expenses totaling ৳ 14,250 (2026-08-01 through 2026-12-31). This cannot be undone. Enter your password to confirm.

If the conditions are not met, the modal tells you why and the action is blocked.
---

## 12. Export Excel report

Click **Export Excel report** to download a native `.xlsx` workbook for the selected term.

The workbook contains three worksheets: **Event Money**, **Expense** and
**Budget**. See the module overview's workbook section above for the maintained
worksheet schema and details.

For column definitions, filtering behavior and formatting details, see the
Excel workbook section in the module overview above.

Tips:

- The selected term filters the workbook the same way the page is filtered.
- Choose `(all terms)` to export everything available.
- Open the file in Excel, Sheets, or any `.xlsx`-capable spreadsheet app.

---

## 13. Read-only access

If you have only `finances.view`:

- You can view all finance information.
- You can download the Excel report.
- Expense, budget, and term mutation buttons are hidden.

This is the clean view for a treasurer or reviewer who should not make changes.

---

## 14. Audit and safety notes

Every mutation is written to the Security Log. The module overview's
permissions and API sections are the source of truth for which changes require
your password: expense edits/deletes, budget mutations, term date changes and
term deletion. The admin chrome checks `finances.view` before the page loads,
and the server enforces authorization on every API call.

Finance audit details identify the acting admin by the **name saved on their
admin account**, not their email. This is a display-time substitution in the
Security Log API; the append-only record stored in D1 is not rewritten. The
same display rule applies to other Security Log text: known admin email
addresses are replaced with their saved names; email addresses without a
matching admin name remain as a fallback for investigating unknown sign-in or
abuse attempts. Password-based successful `login_ok` events are the exception:
they display the user's name followed by `logged in using <email>` so the sign-in
identity remains explicit. Google login entries show the saved name without
exposing an email in the detail.

### Finance realtime updates

The Finance page opens an authenticated WebSocket after its initial authorized
overview loads. Finance mutations publish a small invalidation notification
after the database write; the page then fetches the authoritative overview and
re-renders using the existing tables and summaries. Notifications carry no
ledger rows or personal finance data. On reconnect, the page refreshes
immediately. If disconnected, it refreshes at the Finance page's **60-second**
fallback interval; hidden tabs suspend the socket and polling, then reconnect
and resync when visible. See [`06-Event-RSVP-Guide.md`](06-Event-RSVP-Guide.md)
§7.6 for shared reconnect/backoff and efficiency details.

---

## 15. Mobile behavior

On phones:

- The four tiles use a **2 × 2 grid**.
- The order is **Confirmed income / Pending income**, then **Expenses / Net balance**.
- The expense, event money, and budget tables turn into labeled cards instead of requiring sideways scrolling.
- The top toolbar stacks vertically and the export label shortens.
- The budget table's actions label is hidden; the edit/delete buttons still appear, just like in the expense table.

---

## 16. Common questions

### Why is income not editable here?

Because income is derived from RSVP payment confirmations. That keeps the derived number from ever contradicting the checkout records.

### Why do some expenses not reduce net balance?

Because they are marked **Expense paid from budget**. They still count toward budget usage, but they are excluded from the registration-income net calculation.

### Why does net balance look different from expenses minus income?

Because net balance subtracts **registration-funded expenses only**. Budget-funded expenses stay in the expenses total but are not subtracted from registration income again.

### What happens to expenses outside a term?

They still exist. They appear under `(all terms)` because no term window covers them. Add or adjust term dates if you want them inside a semester view.

### What if I see a duplicate budget error?

Edit the existing budget with the same scope and category instead of creating another one.

### What if a term cannot be deleted?

Check the preview message. Usually the term needs both start and end dates, another term needs its dates completed, or date ranges overlap. Fix those first.

---

## 17. Quick operator checklist

1. Sign in and open Finances.
2. Pick the correct term.
3. Verify confirmed income matches expected confirmed RSVP payments.
4. Check pending income for unpaid transaction IDs waiting for the tick.
5. Record expenses as they happen.
6. Mark budget-funded expenses when they should count against a budget.
7. Review budget bars for the selected term or event.
8. Check the Event Money tab for the events you care about.
9. Export the workbook when you need a handoff or review artifact.
10. Ask a Super Admin if a permission is missing.

---
