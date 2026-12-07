# Irresolvable items from the reference app walkthrough

These are screens or fields that could not be fully read, with the reason and what would be needed to finish them. They are recorded here so nothing is silently skipped. Companion to `04-reference-field-inventory.md`.

Nothing in the reference app was created, saved, submitted, uploaded, copied, or deleted during the walkthrough.

## HR

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| H-1 | Documents Summary (`EMP_DOCUMENT`) | The Document Type dropdown contains only "--Select--". No document types are set up, so there is nothing to summarize. The result grid stays empty for any range. | Document types in the master data, plus employee document records. Neither exists in this reference company. |
| H-2 | Salary Ledger Upload, steps 2 and 3 | Step 1 needs a CSV template file. Steps 2 (Upload List) and 3 (Summary) appear only after a file is chosen. | A sample CSV in the configured header format. The page offers "Download Sample Format" for this. Not downloaded, to respect the download rule. |
| H-3 | Prepare Payroll, "Generate WPS" | Submit generates a WPS salary file for the bank. Its required fields (Employer MOL No., Bank routing code) are not in the visible data. | The employer's MOL number and bank routing code, and approval to generate the file. |
| H-4 | Copy Payroll | The Copy button writes salary rows into the payroll for the chosen period. The period list was not checked. | Approval, plus a chosen period and an employee list. |
| H-5 | Leave Request, Approved and Rejected tabs | Partly resolved: the Applied / Pending tab has data and its 14 columns are recorded. The Approved and Rejected tabs returned no data, so their columns are not confirmed. | Leave decisions in the reference app for those tabs. |

## Management

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| M-1 | All Jobs-MIS, columns to the right | Resolved in this pass: all 60+ columns are recorded. | Nothing. |
| M-2 | All Shipment Summary based on GL date | Resolved: the 01-JAN-24 to 06-DEC-26 run timed out, but 01-DEC-26 to 06-DEC-26 returned rows and the full column list is recorded. | Nothing. |
| M-3 | KPI Report | Runs for 01-JAN-24 to 06-DEC-26 and 01-DEC-26 to 06-DEC-26 both returned no rows. Columns cannot be shown without rows. | KPI records in the reference data. |
| M-4 | Open Leads, Open Enquiry Report, Invoice Status Report (Management Dashboard Reports) | Dialogs load and stay empty. | Retest in a fresh session. |
| M-5 | Pending Claims, Daily Job Summary, GP Statistics, AR, AP, Open Job Status, Job Summary Report | Resolved: each dialog returned data and its columns are recorded. | Nothing. |
| M-6 | Consolidated Profitability tabs | Resolved 2026-12-07: Job Vouchers Breakup (14 cols) and Job Vouchers All (14 cols) both read with rows. Pending Vouchers and Pending Provisions remain genuinely empty — no data in either tab. | Pending-voucher/provision records in the reference data. |
| M-7 | Weekly and Monthly Reports, other tabs | Resolved: Job Details and Salesperson Call Sheet are empty; A/R, A/P, and Bank/Cash were read. | Nothing. |
| M-8 | Top-N Report | Resolved with the Client top-10. | Nothing. |

## Quotations

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| Q-1 | Zip Distance Master | Loads with no rows and no column headers, even after a 10 s wait. | Zip-distance records in the reference data. |
| Q-2 | Vendor Quotation Analyzer (AI) List | Shows "No data found" with dates from 01-DEC-26 to today. Upload not used. | Vendor quotation records. |
| Q-3 | All Quotations Chargewise, columns to the right | Resolved: the full 36-column list was read with get_page_text. | Nothing. |

## Sales

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| S-1 | Call Sheet, Lead, Rate Charges, Sales Budget | Resolved: the Create forms were opened, read, and left unsaved. The lists have no rows at default filters. | Nothing. |
| S-4 | Client Request List, Sales Dashboard, Shipments List-Sales | No Create button on these lists. | Nothing. |
| S-2 | Sales Dashboard buttons | Partly resolved (re-tested 2026-12-07 with a wide date range): A/R Receivables Ageing and GP Statistics (Pie-Chart) both return rows with confirmed columns. Closed Job Report, Job Summary Report, Open Enquiry Report, and Open Leads still stayed on the spinner even over `01-JAN-24`–today. | Retest those four with a fresh reference-app session; may be a dead feature for this tenant. |
| S-3 | Visiting Card Data Extractor | Resolved: the list shows "No Data Found". Scan Visiting Card (an upload) was not used. | Nothing without an approved upload. |
| S-4 | Reports - Sales (11 tiles) | Resolved 2026-12-07: submitted each with `01-JAN-24` onward. 8 of 11 now have confirmed columns with rows (A/R Aging, Lost Client Report, Profitability Report, Salesman Performance Report's New Client List/Shipment List/Outstanding tabs, Salesperson Performance Format1, Salespersonwise Invoice, Salespersonwise Voucher Report, Speed of Invoice). 3 remain unconfirmed: Call History is blocked by a client-side JS bug in the reference app's own Client lookup (not a data gap), Clients Not Visited genuinely returns zero rows over a 2+ year range, Sales Call Target Customer List likely shares Call History's broken widget. | Call History/Sales Call Target Customer List need the reference app's own bug fixed; Clients Not Visited needs real visit-tracking data that doesn't exist for this tenant. |

## Masters

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| MA-1 | Zone Master | The grid header did not render; a different table showed instead. | Reload the page or retry the tile. |
| MA-2 | Create forms for Masters | Resolved: the Create forms were opened, read, and left without saving (see "Create forms" in `04-reference-field-inventory.md`). Lists with no Create button: Attachments Search, Blocked Organization, Address Search, Contacts Search, Custom Report, Notifications, WhatsApp SMS History. Category Master uses inline Add Row, not a form; not used. | Nothing. |
| MA-4 | Organization > Create Using GSTIN | Opens a GSTIN lookup form that calls an external company lookup. Not run, to avoid sending a number outside the app. | Approval to run a lookup. |
| MA-3 | Category Master inline editing | Save and Edit are inline controls. Not used. | Approval before any edit. |

## Not opened on purpose (need your approval)

| # | Item | Why not opened |
|---|---|---|
| X-1 | User Access, New User Request | Creates a user request for a new account. |
| X-2 | Data Backup Export, Request Backup | Creates a backup request. |
| X-3 | Visiting Card, Scan Visiting Card; Vendor Quotation Analyzer, Upload | Upload-based. |
| X-4 | Operations and Customer Service Create wizards beyond step 1 (Create Shipment, Create Enquiry) | Earlier decision: only step 1 read, to avoid creating draft records. |

## My Reports

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| MR-1 | Get available reports button | May write a user-report setting. Not pressed. | Approval to press it. |

## Earlier items carried forward (Customer Service, Operations, Documentation)

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| C-1 | Create Shipment, steps 2 to 4 | Each step is part of a wizard. Moving past step 1 likely creates a draft shipment record. | Approval to create a draft, or an existing shipment to open read-only. |
| C-2 | Create Enquiry, steps 2 to 4 | Same reason as C-1. | Same as C-1. |
| C-3 | Carting Create form | Opened and read, but the Carting search has no data, so its result columns are unconfirmed. | Carting data in the reference app. |
| C-4 | Agent Followup, Client Followup | No follow-up records exist for the tested origin agent or client. | Follow-up records in the reference app. |
| C-5 | Sailing Schedule, result columns | Search over 2024 to 2027 returned no rows. | Sailing schedule records. |
| C-6 | Export Container Movement, result columns | No rows and no column headers for the default filters. | Container movement records. |
| C-7 | Pending Cargo Report Export and Import | No pending (received but unlinked) shipments exist, so no rows. | Shipments in the received, unlinked state. |
| C-8 | Sector/POD Wise Carting Report | No rows with the default branch and department. | Carting records for MUMBAI / LCL EXPORT. |
| C-9 | Operation Dashboard: Pending Claims, Invoice Status, Closed Job, Job Summary | Clicking Pending Claims did not change the view in the test. The other three were not clicked. | Retest in a fresh session. |
| C-10 | Container Activity List (Reports - Docs) | The wide range (2024 to 2026) stayed in a loading state. A 2026-only range returned data. | Nothing: the 2026 range is recorded. |
| C-11 | Container Transaction and Storage (Reports - Docs) | No rows and no column headers for the defaults. | Container transaction records. |
| C-12 | Despatch Report (Reports - Docs) | Resolved: the first run showed no columns, and the second run returned data. The 8 columns are recorded. | Nothing. |
| C-13 | Update DO - Closed Job | No closed export jobs in the date range. | Closed export jobs. |
| C-14 | Loss Profit Job List | No rows with default filters. | Jobs with booked cost and unbooked sale. |
| C-15 | CGM EDI Vessel List | Needs a vessel and voyage to search. The page says so. | A vessel and voyage that exist in the master data. |
| C-16 | Cargo Tracking (Air), Charge Template, Container No / Transport upload, Truck Position upload, Job Download, IAL EDI, MBL & HBL Analyzer, Vendor Quotation Analyzer, Visiting Card Scanner | Upload wizards need a file. Charge Template and Visiting Card had no data. | Files to upload, or the records to view. |
| C-17 | Bulk Cost Entry (opened directly) | The dialog cannot render at its own URL. It only opens from the home-page card. | Open it from the menu card; this was done and recorded. |
| C-18 | Voucher Batch Processing | Changes many vouchers in one click. Only the filters were read. | Approval before any batch run. |
| C-19 | Payment Request Monitor, Create Payment Request | Not run. Creating a payment request is a financial action. | Approval for each request. |

## Accounts and Administrator (added 2026-12-07, second live pass)

| # | Screen | Why it could not be completed | What is needed to finish |
|---|---|---|---|
| AC-1 | Administrator module (entire module) | No left-nav card, not in the logged-in user's own Module List, no admin link under the top-bar user menu. Role-gated for this standard-user login — same finding as the original walkthrough. | An admin-tier account. |
| AC-2 | Chart of Accounts master | No tile in the 37-tile Masters list for this login. | An admin-tier or accounts-role account. |
| AC-3 | Trial Balance, Balance Sheet, Profit and Loss, AR/GL Journal/VAT reports | Confirmed to exist as named categories in Data Backup Export's export-selection checklist (page 173), but that checklist only queues a backup/export — it is not a link into a live report viewer. No other navigable path found. | An admin-tier or accounts-role account. |

## Rules that limited the walkthrough

- Create wizards were read only at step 1, to avoid creating draft records.
- File uploads, WPS generation, payroll copy, batch status changes, and Agent EDI downloads were not run.
- Downloads were not started.
- Personal data (employee names, salaries, bank and contact details, client addresses, driver names) was not copied into the notes. Only field names are recorded.
