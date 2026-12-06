# Human review checklist: reference app (fresacloud.com) walkthrough

Companion to `04-reference-field-inventory.md` (the inventory) and `05-irresolvable-items.md` (what could not be finished). This file lists what a person should check or decide.

## 1. Read-only rule: what was done and what was not

**Done (read-only):**
- Opened every menu item in every module (Customer Service, Operations, Documentation, HR, Management, Quotations, Sales, Masters, My Reports).
- Ran report filters and Submit on read-only reports, with date ranges (no writes).
- Opened Create, Add, and Edit forms to read their fields, then left without pressing Save. Nothing was saved.
- Clicked Close or Cancel on dialogs, and navigated away from forms.

**Not done (needs approval before anyone runs it):**

| Item | Why it is not read-only |
|---|---|
| New User Request (User Access) | Submitting creates a request for a new login account. |
| Request Backup (Data Backup Export) | Starts a company backup. Uses the one daily request and creates files that last 48 hours. |
| Create Using GSTIN (Organization) | Search sends the GST number to an external registry. Save creates an organization record. |
| Scan Visiting Card (Visiting Card Data Extractor) | Uploads the card image to an AI service. Save creates contact records. |
| Upload (Vendor Quotation Analyzer) | Uploads vendor quotation files and runs AI analysis. |
| Create Shipment, steps 2 to 4 | Moving past step 1 likely creates a draft shipment. Not confirmed. |
| Create Enquiry, steps 2 to 4 | Same as above. Not confirmed. |
| Save, Submit, Upload, Download, Batch, Delete buttons on any form | Writes data or files. None were used. |

**Accidental clicks (no effect on data):** three clicks landed on the wrong control during the walkthrough. One opened a report page, one opened Report Bookmarks (cancelled), and one opened the AWB Stock dialog. No Save was pressed.

## 2. Stuck items (retry needed; session ended before retry)

These showed a spinner or a loading state, not "no data." They need a retry in a fresh session.

- Sales Dashboard: Closed Job Report, Job Summary Report, Open Enquiry Report, Open Leads. (Retry was interrupted: "Your session has ended.")
- Management Dashboard Reports: Open Leads, Open Enquiry Report, Invoice Status Report.
- Zip Distance Master: loads with no rows and no headers.
- Zone Master: the page shows a billing-style table (Blc Id, Blc Blm Id, Blc Sale Local Amount), not zone records. Possibly a reference-app defect. Human check needed.
- Operation Dashboard: Pending Claims (earlier, the view did not change). Retest.

## 3. Empty items (no data in the reference account; noted only)

These returned "No data found" or an empty grid with no column headers. Nothing else to do unless the account has data.

- KPI Report (no rows for two date ranges).
- Vendor Quotation Analyzer list (no rows).
- Rate Charges (Tariff Sheet), Sales Budget, Sales Call Dashboard target panel, Salesperson Performance tabs (Call List, New Client List, Shipment List, Outstanding).
- Complaints, Voyage Master, Storage Slab, Tracking Users, Port Clause Map, Favorites, Notifications, WhatsApp SMS History, Region, Activity, and Container Transaction/Export/Carting reports from the earlier passes.
- My Reports: empty for this user.

## 4. Accounts not in this reference account

- Accounts, Settings, and Administrator do not appear in the menu for this user. The clone includes them. Needs a decision: does the comparison include them, and does the reference user need different access?

## 5. Decisions for the reviewer

1. Approve or refuse each item in section 1 before anyone runs it.
2. Decide whether to retry the stuck items in section 2 (needs the reference app signed in again).
3. Confirm whether the Zone Master display is a defect to report to the vendor.
4. Confirm the scope of the clone comparison (section 4 included or not).
5. Confirm whether the inventory file should be shared outside the team. It contains field names and report structure, not personal data (names, salaries, bank details, addresses, contact values were left out).

## 6. Data handling

- No personal values from the reference app are in these files. Field names, filter names, and column headers only.
- The database password given in chat was used once in a command and not written to any file.
