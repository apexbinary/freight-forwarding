# Screens and features that could not be checked: no data in the reference account

Companion to `04-reference-field-inventory.md` (the inventory), `05-irresolvable-items.md`, and `06-human-review-checklist.md`.

This file lists only screens where the reference app returned **no rows or "No data found"** for every search tried. For these, the result columns, the behaviour of the grid, and the row actions are **not confirmed**. Filters and Create forms are recorded where they were read.

Screens that spun without returning (not the same as empty) are listed in `06`, section 2, and not repeated here.

## How to use this list

- Do not build the result grid for these screens from guesses. Build the filters and the page shell from `04`. Leave the grid as a TODO until a reference account with data is available, or until the product owner gives the column list.
- When a reference account with data becomes available, run the screen once with a wide date range (for example 01-JAN-24 to today), read the header with page text, and add the columns to `04`.

## 1. Customer Service

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| Agent Followup (`AGENT_FOLLOWUP`) | R1 | Wide range, All Records, Origin Agent set to GLOBAL VISION SHIPPING AGENCIES INDIA PVT LTD | Result columns, row actions |
| Client Followup (`CLIENT_FOLLOWUP`) | R3 | Wide range, All Records, Client set to SUNROCK (IMPEX) | Result columns, row actions |
| KPI Status with Shipment and Job details (`SHIPMENT_JOB_KPI_LIST_STATUS`) | R10 | Wide range, default filters | Result columns. The KPI List and Department filters were not set; retry with them. |
| Sailing Schedule (`SSD_LIST`) | 4 (Customer Service) | 01-JAN-24 to 31-DEC-27 | Result columns |

## 2. Operations

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| Carting (`CARTING_LIST`) | O1 | Default filters | Result columns (the Create form was read) |
| Export Container Movement (`EXPORT_CONTAINER_MOVEMENT`) | O7 | Default filters, wide range | Result columns |
| Pending Cargo Report Export (`PENDING_CARGO_REPORT_EXP`) | O13 | As on 06-DEC-26, Department SEA EXPORT FCL | Result columns. Means "no shipments received but unlinked" for that date. |
| Pending Cargo Report Import (`PENDING_CARGO_REPORT_IMP`) | O14 | As on 06-DEC-26, Department SEA IMPORT FCL | Result columns |
| Sector / POD Wise Carting Report (`SECTOR_POD_WISE_CARTING_REPORT`) | O15 | Default Created Branch MUMBAI, default department | Result columns |
| Operation Dashboard: Pending Claims, Invoice Status, Closed Job, Job Summary | O10 | Clicked Pending Claims; the view did not change | The other three views were not clicked. Retest. |

## 3. Documentation

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| CGM EDI Vessel List (page 931) | D5 | Default filters; page needs a vessel and voyage | Result columns. The download itself was not run. |
| Charge Template List (page 923) | D7 | Default | Result columns. The page says "No data found" (no templates in this reference company). |
| MBL & HBL Analyzer (AI) List (page 980) | D13 | Default | Result columns. The page says "No data found". Upload not used. |
| Update DO, Closed Job (page 1023) | D16 | Wide range | Result columns. The menu says DO No., DO Date, and DO Status are updated for closed export jobs. |
| Loss Profit Job List (page 1325) | R-D12 | Default filters | Result columns. The menu says it lists jobs with booked cost and no sale, which may explain the empty result. |
| Container Transaction and Storage (page 945) | R-D21 | Default | Result columns and header |
| Warehouse Dock Schedule Report (page 693) | 8 (Customer Service/Warehouse) | Default range (today), Client All | Result columns. The Create "Dock Schedule" dialog was read and cancelled. |
| HBL / HAWB Draft to Shipment - AI (page 2710, "HBL Upload List") | 9 | Date Range required; the list shows "No data found" | Result columns. Upload not used. |

## 4. HR

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| Leave Request, Approved tab | H2 | Wide range, All Branch | Result columns (the Applied tab has data and is recorded) |
| Leave Request, Rejected / Cancelled tab | H2 | Wide range | Result columns |
| Documents Summary (`EMP_DOCUMENT`, page 1632) | H5 | 01-JAN-24 to 06-DEC-27 | Result columns. The Document Type list contains only "--Select--", so no document types exist. |
| Salary Ledger Upload, steps 2 and 3 | H4 | Step 1 read; upload not used | Steps 2 and 3 (they appear only after a CSV file is chosen) |
| Employee Master, Education, Address, Documents, Work Experience, Account, and Bank tabs | H1 | Create form read; each tab shows an empty grid with an Add button | Grid columns for each tab (the grid headers were not read when empty) |

## 5. Quotations

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| Zip Distance Master (`ZPD_LIST`) | Q3 | Loaded with a 10 s wait | Columns (no headers rendered); row actions |
| Vendor Quotation Analyzer (AI) List | Q4 | 01-DEC-26 to today | Result columns. Upload not used. |

## 6. Sales

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| Call Sheet (`CALL_SHEET`) | Sales | Default filters | Result columns (the Create form was read) |
| Sales Lead (`LEAD_LIST`) | Sales | Default filters (Followup, Today) | Result columns (the Create form was read) |
| Rate Charges / Tariff Sheet | Sales | Default; the Owner and Client filter chips show no rows | Result columns (the Create form was read) |
| Sales Budget (`SBD_LIST`) | Sales | Default | Result columns (the Create form was read) |
| Sales Call Dashboard, "Salesperson Wise Target" panel | Sales | Default dates | Chart or grid content |
| Shipments List-Sales | Sales | Default filters | Result columns (the filters were read) |
| Sales Dashboard: Closed Job, Job Summary, Open Enquiry, Open Leads, GP Statistics summary | Sales | Submit, then open each | Result columns. These stayed on a spinner and are listed in `06` section 2 as stuck. The A/R Receivables Ageing report did return rows. |
| Call History | Sales | Default | Result columns (Client is required) |
| Sales Call Target Customer List | Sales | Default | Result columns (grouped by Salesperson Name; no rows) |
| Salespersonwise Invoice | Sales | Default | Result columns |
| Salespersonwise Voucher Report | Sales | Default | Result columns |
| Speed of Invoice | Sales | Default | Result columns |
| Salesperson Performance, tabs Call List, New Client List, Shipment List, Outstanding | Sales | Default | Result columns (headers only, no rows) |
| Visiting Card List | Sales | Default; the page shows "No Data Found." | Result columns. Scan not used. |

## 7. Management

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| Complaints (`CML_LIST`) | M1 | 01-JAN-24 to 06-DEC-26 | Result columns. No Create button on this screen. |
| KPI Report (`KPI_REPORT`) | M7 | 01-JAN-24 to 06-DEC-26 and 01-DEC-26 to 06-DEC-26 | Result columns |
| Management Dashboard Reports: Open Leads, Open Enquiry Report, Invoice Status Report | M6 | After Submit | Result columns. These stayed on a spinner and are also listed in `06`. |
| Management Dashboard charts: Top 10 Customers by GP, Top 10 Customers by Volume | M5 | Default dates | Chart content (the chart showed "no data") |
| Data Backup Export, backup history | M2 | Default | History grid (shows "No backup requests yet"). Request Backup not run. |
| Weekly and Monthly Reports, Job Details and Salesperson Call Sheet tabs | M7 | Default dates, Type unset | Result columns |

## 8. Masters

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| AWB Stock Master (`AWB_STOCK_LIST`) | Masters | Default | Result columns. The Create button opens an allocation dialog, not a master form. |
| Activity Master | Masters | Default | Result columns (the Create form was read) |
| City Master | Masters | Default | Result columns (the Create form was read) |
| Clause Master | Masters | Default | Result columns (the Create form was read) |
| Commodity Master | Masters | Default | Result columns (the Create form was read) |
| Custom Report Master | Masters | Needs a Report Name first | Result columns |
| HS Codes | Masters | Default | Result columns (the Create form was read) |
| Notifications | Masters | Default | Result columns. No Create button. |
| Region Master | Masters | Default | Result columns (the Create form was read) |
| Storage Slab Master | Masters | Default | Result columns (the Create form was read) |
| Tracking Users | Masters | Default | Result columns (the Create form was read; the form pre-fills the logged-in user, so it is not recorded) |
| Voyage Master | Masters | Default | Result columns (the Create form was read) |
| WhatsApp SMS History | Masters | Default (today) | Result columns. Filters were read. |
| Favorites (Bookmark Manager) | Masters | Default | Result columns (the Add form was read) |
| Port Clause Map | Masters | Default | Result columns (the Create form was read) |
| Zone Master | Masters | Default | The page shows a different billing-style table, not zone records. Human check needed (see `06`). |

## 9. My Reports

| Screen | Inventory section | Tried | Unconfirmed |
|---|---|---|---|
| My Reports (page 319) | My Reports | Default | Everything. The list is empty for this user. "Get available reports" was not pressed. |

## 10. Summary by count

- Customer Service: 4 screens
- Operations: 6 rows
- Documentation: 8 rows
- HR: 5 rows
- Quotations: 2 rows
- Sales: 14 rows
- Management: 6 rows
- Masters: 16 rows
- My Reports: 1 row

62 rows in total. Many Masters entries are empty tables, which is normal for a new company.

## 11. Next step to close this list

1. Get a reference account, or product-owner data, that has rows in these screens. Run each screen with a wide date range and read the header with page text.
2. Add the confirmed columns to `04` and remove the entry here.
3. Anything still empty after that stays here as "no data in reference".
