# Reference app field inventory (fresacloud.com, Asiaan Tiger Lines)

Companion to `03-reference-menu-walkthrough.md`. This file holds the field-level detail for each screen.

## Status (update as modules finish)
- Customer Service: complete (main items and 16 Reports - CS). Some results are empty for this data: Agent and Client Followup.
- Operations: complete (15 screens). Empty results for Carting, Export Container Movement, Sector/POD Carting, and some dashboard views.
- Documentation: complete (20 items, 22 Reports - Docs, Work In Progress). Empty results for Container Transaction and Update DO. CGM EDI, Charge Template, and the upload wizards were not run.
- HR: complete. Employee Master (all 10 tabs), Leave (Applied tab has data; Approved and Rejected are empty), Payroll (list, Create, Prepare Payroll, Copy Payroll, all read without running), Salary Upload (step 1 only), Annual Leave Report, Documents Summary (no document types exist). Items that can't be finished are in `05-irresolvable-items.md`.
- Management: field-level pass done (All Jobs-MIS full, Management Dashboard Reports, 11 Reports - MIS tiles, Complaints, Data Backup, User Access, User Wise Performance). Gaps are in `05-irresolvable-items.md`.
- Quotations: field-level pass done (All Quotations, Online Tariff, Zip, Vendor Analyzer, Reports - Quotation). Gaps in `05-irresolvable-items.md`.
- Sales: field-level pass done (9 tiles at form level). Reports - Sales: live-verified 2026-12-07, 8 of 11 tiles fully confirmed with rows; 3 remain columns-unconfirmed (1 blocked by a bug in the reference app itself, 2 genuinely empty/lookup-blocked). Gaps in `05-irresolvable-items.md`.
- Masters: all 37 tiles read. Zone header gap in `05-irresolvable-items.md`.
- My Reports: empty for this user.
- Accounts: not in the original pass (no left-nav card for this login); live-verified 2026-12-07 via the Home dashboard's invoice/voucher shortcuts. Core voucher-list screen (AC1) fully confirmed (43 columns/14 filters); Chart of Accounts, Trial Balance/Balance Sheet/P&L, AR/AP detail, and the Create voucher forms still open.
- Administrator: confirmed inaccessible for every login tried so far (role-gated) — would need an admin-tier account.

## How each screen was inspected
- **Search filters**: read from the page's form controls. Each entry gives the label and the control type (text, dropdown, date, or lookup list). Dropdown option lists are shown only where they were read.
- **Result columns**: taken from the "Columns to search" list. This lists the report's searchable columns, which is a subset of the full result grid. Screens with no data returned no column headers, so the grid's full column set is not confirmed for those.
- **Create / Edit forms**: opened, read, and cancelled without saving.
- Read-only: report searches were run with default filters. Nothing was saved, submitted as data, uploaded, or deleted.

<!-- END -->

## Operations

### O1. Carting (`CARTING_LIST`, "Carting List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Created Branch, Client, Sales Person, Origin, Destination (lookups, default All), Department (dropdown), Carting No. (text), Consignee and Shipper (lookups). Button: Submit.
**Result:** no rows for 01-JAN-24 to 06-DEC-26. Result columns not confirmed.
**Buttons:** Create Shipment from Multiple Carting, Attach/Detach Carting, Create.

**Carting Details form (Create, a full page, read without saving):**
| Field | Type | Required | Notes |
|---|---|---|---|
| Branch | lookup | yes | default MUMBAI |
| CFS | dropdown | no | |
| Shipper | dropdown | no | |
| Cargo Received Date | date | no | default today |
| No. of Pcs | number | yes | |
| Shipping Bill No. | text | yes | |
| CFS Remarks | multi-line text | no | |
| Carting No | auto | - | generated on save |
| Client | dropdown | yes | |
| Consignee | dropdown | no | |
| Commodity Desc | multi-line text | no | |
| G.Weight | number | no | |
| Shipping Bill Date | date | no | |
| POL | dropdown | no | |
| Carting Date | date | no | |
| CHA | dropdown | no | |
| Department | dropdown | yes | |
| Marks & No. | multi-line text | no | |
| Volume | number | no | |
| Salesperson | dropdown | no | |
| POD | dropdown | no | |
| POF | dropdown | no | |

**Record sidebar on this form:** Comments, Follow Up, Attachments, References, Tags, Links, Likes, Complaints, Video Call, History. This is the record sidebar described earlier.

Buttons: Back, Save. Not saved; left via navigation.

### O2. Container Load List (`CONTAINER_LOAD_LIST`, "Container Load List")
**Search filters:** From Date and To Date (date text), Department (dropdown: All, LCL EXPORT, SEA EXPORT FULL CONTAINER LOAD), Status (dropdown: All, Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice), POL (lookup), Vessel Name (text), Voyage No (text), POD (lookup), Job No., Shipment No., BL No. (text). Button: Submit.
**Report settings (grouping):** control breaks by Job No, Vessel Name, Voyage No, ETD, and Cutoff Date. Each job is a header with these five values, then its shipments below.
**Result columns (confirmed with rows, 01-JAN-24 to 06-DEC-26, 100 rows shown):**
- Group header: Job No., Vessel Name, Voyage No., ETD, Cutoff Date.
- Detail: Shipment No., Shipment Date, HBL No., Client, Freight Terms, POL, POD, POF, No of Pcs, Unit, G.Weight, Volume, Is Transhipment ?, Transhipment ETA.
- Totals per group: Sum of No of Pcs, G.Weight, and Volume.

### O3. Container Load Plan Summary (`CONTAINER_LOAD_PLAN_SUMMARY`, "Container Load Plan Summary")
**Search filters:** ETD From Date and ETD To Date (date text), Department (dropdown: All, LCL EXPORT, SEA EXPORT FULL CONTAINER LOAD), POD (lookup). Button: Submit.
**Result columns (18, seen with rows on the earlier read):** Country, POD, Local Expected Weight, Local Expected Volume, Local Received Weight, Local Received Volume, Trans Expected Weight, Trans Expected Volume, Trans Received Weight, Trans Received Volume, Total Expected Weight, Total Expected Volume, Total Received Weight, Total Received Volume, Total Weight, Total Volume, Planned wgt, Planned vol.
**Column definitions (shown on the page):** Local Expected = shipments in BOOKED status. Local Received = shipments in RECEIVED status. Transhipment Expected = transhipment shipments whose container unpack date is not entered. Transhipment Received = transhipment shipments whose unpack date is entered. Planned = shipments whose container pack date is entered.

### O4. Daily Collection report - CFS (page 1012)
**Search filters:** From Date and To Date (date text). Button: Submit.
**Result columns (21, confirmed with rows):** Branch, Voucher No., Voucher Date, GL Date, Status, Book, Account Name, Currency, Ex-Rate, Amount, FCY Amount, Dr FCY Amount, Cr FCY Amount, Dr Amount, Cr Amount, Narration, Job No., Shipment No., Created By, Department, BOE No.
**Note:** the rows are invoice vouchers that are POSTED, taken from the invoice list the user created.

### O5. Export Cargo Receipt List (`EXPORT_CARGO_RECEIPT`)
**Search filters:** From Date and To Date (date text), Client (lookup), Sales Person (lookup), Status (dropdown, 15 values as in Container Load List), Department (dropdown: All, AIR EXPORT, LCL EXPORT, SEA EXPORT FULL CONTAINER LOAD), Origin, Destination (lookups), BL No (text). Button: Submit.
**Result columns (22, plus a row-link column, confirmed with rows):** Client, Shipment No., Department, Shipment Date, Status, Sales Person, BL No, BL Date, Vessel, Voyage No, POR, POL, ETD, POD, ETA, POF, No of Pcs, Volume, Gross Weight, P.Sale, P.Cost, P.GP.

### O6. Export Container Loading (`EXPORT_CONTAINER_LOADING`, "Export Container Loading List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Department (dropdown, required in practice: LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTAINER LOAD, SEA IMPORT FULL CONTAINER LOAD), Job No., Container No. (text), CFS (dropdown), Terminal (dropdown), Filter (dropdown: "Loaded Date is not Entered" (default), All). Button: Submit.
**Result columns (confirmed with rows, Sea Export FCL):** Attach Into Shipment (action), Container Info (group: Job No., No of Subjob, Job Date, Department, POR, POD, Container No., Report, Type, No of Pcs, G.Weight, Volume, TEU, Loaded Date, Terminal, CFS).
**Action:** "Attach Into Shipment" links a container to a shipment. It was not used.

### O7. Export Container Movement (`EXPORT_CONTAINER_MOVEMENT`)
**Search filters:** Date Range (dropdown: Shipment Date, Job Date, ATD/ETD, ATA/ETA, Created Date), From Date and To Date (date text), Department (dropdown: SEA EXPORT FULL CONTAINER LOAD), Job No., Container No., Shipment No. (text), Pickup Code (dropdown: MT Empty Depot, CU Delivery Location, YD Yard, CT Container Terminal), Delivery Code (same four values), Client (lookup). Button: Submit.
**Result:** no rows and no column headers for the default filters, even over 01-JAN-24 to 06-DEC-26. Result columns not confirmed. The page says "This report took 0.35 seconds", so the search ran.

### O8. Import Cargo Delivery (`IMPORT_DELIVERY`, "Import Delivery List")
**Search filters:** From Date and To Date (date text), Client (lookup), Sales Person (lookup), Status (dropdown, 15 values), Department (dropdown: All, AIR IMPORT, LCL IMPORT, SEA IMPORT FULL CONTAINER LOAD), Origin, Destination (lookups), Shipment No., BL No. (text). Button: Submit.
**Result columns (23 data columns plus a row-link column, confirmed with rows):** Client, Carting No, Department, Shipment Date, Status, Sales Person, BL No, BL Date, Vessel, Voyage No, POR, POL, ETD, POD, ETA, POF, No of Pcs, Volume, Gross Weight, P.Sale, P.Cost, P.GP, Delivery Date.
**Note:** this screen has a "Carting No" column that the export screens do not have.

### O9. Import Container Unloading (`IMPORT_CONTAINER_UNLOADING`, "Import Container Unloading List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Department (dropdown: LCL IMPORT, SEA IMPORT FULL CONTAINER LOAD), Job No., Container No. (text), CFS (dropdown), Terminal (dropdown), Filter (dropdown: "Cargo Unpack Date is Not Entered" (default), All). Button: Submit.
**Result columns (confirmed with rows):** Container Info (group: Job No., No of Subjob, Job Date, Department, POR, POD, Container No., Report, Type, No of Pcs, G.Weight, Volume, TEU, Cargo Unpack Date, Terminal, CFS).

### O10. Operation Dashboard (`OPERATIONS_DASHBOARD`, "Operation Dashboard")
**Search filters:** From Date and To Date (date text), Created Branch (lookup, default All), Department (lookup, default All), Client (lookup, default All), Controlling Branch (dropdown: MUMBAI, CHENNAI, TUTICORIN), Account (lookup, default All), Job Status (dropdown, default All), Voucher No. (text), Job No. (text). Button: Submit.
**Dashboard buttons (enabled after Submit):** Open Job Status, Pending Claims, Invoice Status Report, Closed Job Report, Job Summary Report. Only the first is shown as a table on load.
**Result columns (KPI Status For Open Jobs, confirmed with rows):** Client Name, Job Number, Job Created Date, Job Date, Latest KPI Update Date, Latest KPI Status, Remarks.
**Dashboard buttons, tested:** clicking Open Job Status showed the same grid, under the heading "Operation Dashboard - Open Job Status". Clicking Pending Claims did not change the grid in the test. Invoice Status Report, Closed Job Report, and Job Summary Report were not clicked. Their columns are not confirmed.

### O11. Operations Dashboard Based on Job Status Wise (`DASHBOARD_JOB_STATUS_WISE`)
**Search filters:** Date Range (From Date and To Date, date text), Branch (lookup, default All), Created By (dropdown, default -Select-). Button: Submit.
**Result (confirmed with data):** not a grid. It shows cards: TOTAL JOBS (5,906 across 2 statuses), CANCELLED (21, 0.4%), OPENED (5,885, 99.6%). Each card is a count and a percentage of the total, by job status.

### O12. Outstanding Cargo Summary Report (`CARGO_SUMMARY`, "Carting Details Report List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Client, Sales Person (lookups), Status (dropdown, 15 values), Department (dropdown: All and the department list), Origin, Destination (lookups), Shipment No (text). Button: Submit.
**Result columns (confirmed with rows, 22 data columns plus a row-link):** Client, Carting No, Department, Shipment Date, Status, Sales Person, BL No, BL Date, Vessel, Voyage No, POR, POL, ETD, POD, ETA, POF, No of Pcs, Volume, Gross Weight, P.Sale, P.Cost, P.GP.
**Note:** the page title says "Outstanding Cargo Summary", but the grid is a carting-details list. Carting No is in this grid and not in the Pending Cargo Reports.

### O13. Pending Cargo Report Export (`PENDING_CARGO_REPORT_EXP`, "Pending Cargo Report Export")
**Search filters:** As on Date (date text, **required**), Client, Sales Person, Origin, Destination (lookups, default All), Department (dropdown, **required**: LCL EXPORT, SEA EXPORT FULL CONTAINER LOAD), Shipment No., HBL / HAWB No. (text). Button: Submit.
**Result:** no rows for As on 06-DEC-26, Department = SEA EXPORT FULL CONTAINER LOAD. The report lists shipments that are received but not linked to a master job or container, so no rows means none are pending. Result columns not confirmed.
**Note:** the Department value may appear reset on the page after Submit. The screenshot shows it kept, and the run went ahead. Check the screenshot, not the text, when using this screen.

### O14. Pending Cargo Report Import (`PENDING_CARGO_REPORT_IMP`, "Pending Cargo Report Import")
**Search filters:** As on Date (date text, **required**), Client, Sales Person, Origin, Destination (lookups, default All), Department (dropdown, **required**: LCL IMPORT, SEA IMPORT FULL CONTAINER LOAD), Shipment No., HBL / HAWB No. (text). Button: Submit.
**Result:** no rows for As on 06-DEC-26, Department = SEA IMPORT FULL CONTAINER LOAD (run confirmed by the screenshot). Result columns not confirmed.

### O15. Sector/POD Wise Carting Report (`SECTOR_POD_WISE_CARTING_REPORT`, "Sector wise report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Created Branch (dropdown, **required**, default MUMBAI), Department (dropdown, **required**, default LCL EXPORT), POD (lookup, default -Select-). Button: Submit.
**Result:** with the defaults over 01-JAN-24 to 06-DEC-26, no rows are shown. Result columns not confirmed.

---
**Operations module status:** all 15 screens read (O1 to O15). Several results are empty for the reference data, so their columns are not confirmed: O1 Carting, O7 Export Container Movement, O13 Pending Cargo Export, O14 Pending Cargo Import, O15 Sector/POD Carting, and the O10 dashboard buttons (except Open Job Status).

## Documentation

### D1. All Jobs (page 850, "All Jobs" / "ALL JOBS LIST")
**Search filters:** Date Range (dropdown: Job Date, ATD/ETD, ATA/ETA, Created Date, B/L Date, Shipment Date), From Date and To Date (date text), Branch, Client, Sales Person, Department, Origin, Destination (lookups), Job No., MBL / MAWB No., Shipment No., HBL / HAWB No., Container No. (text), Job Status (dropdown), Created User (lookup), Operational Status (dropdown, many values including Opened, Validated, Activity Completed, Closed, Re-Opened, Exit, MOFAIC, Customs, On Rail, Discharged, Out For Delivery, Delivered, Pick up, VAT Inspection, Refund Of Deposit, NON Remittance Claim, On Hand, Booking Created, Booking Confirmed, Shipment Gate out, Cargo Loaded, Customs Under Process, Customs Completed, Shipment Gate In, Shipment Load Listed, Shipment Onboard, VSL/FLGHT Departed, VSL/FLGHT Arrived, Initiated, Do Requested, Do Received, Declaration Under-process, Under Inspection, Custom Cleared, Delivery Scheduled, Mofaic Pending, Job Completed, Escalated to A/c, Docs Pending, Shipment Picked Up, Shipment in Transit, On Duty Payment, Bayan Booked, Not Discharged, On Inspection, On Sealback, Waiting For Discharge, Vessel Sailed, On Demurrage). Buttons: Back, Upload Manifest, Create, Submit, Job Summary.
**Result columns (55, confirmed with rows, 01-JAN-24 to 06-DEC-26):** Job No., Branch, Department, Report, Job Date, Shipment No., Job Status, No of Subjob, MBL No., BL No., Client, Sales Person, Vessel/Flight Name, Vessel/Flight No., POR, POL, POD, POF, ETD, ETA, Total Pcs, Total Volume, Gross Weight, Remarks, Created User, Created On, Customer service, Freight Terms, Carrier Booking No., Carrier Booking Date, Documentation Cutoff Date, AES Filing Date, First Receiving Date, Port Cutoff Date, Document Ref No, Quote No, INCO, Operational Status, Routed, Routed By, Carrier Agent, Declaration No, No.of.TEU, Shipment List, Internal Remarks, Invoice No., Pricing Coordinator, Operation, Enquiry No, Consignee, Shipper, Delivery Agent, Client Status, Job Close Remark, POL Country.

### D2. BOE Dashboard (page 940, "BOE Dashboard")
**Search filters:** From Date and To Date (date text), Branch, Client, Sales Person, Department, Origin, Destination (lookups), Job No, Created User (text or lookup), Job Status (dropdown, default All), BOE Type (dropdown, default -Select-, about 60 customs declaration types, UAE: Cargo Transfer, EX1 to EX3, IM4 to IM9, Fz and CW transit and transfer types, Export/Import/Temporary/Transit statistical declarations). Buttons: Open Job Status, Pending Claims (enabled after Submit), Submit, Options.
**Result columns (confirmed with rows, 5 shown):**
- Dashboard grid (40 columns): Enquiry No, Client, Department, Salesperson, POL, POD, Comments / Remarks, Job No, Job Date, HBL/HAWB No, No of pieces, Chargeable Weight, Vessel / Flight Name, Vessel / Flight No, Voyage / Airline Booking Number, Vehicle Number, Shipping Line, Shipment No, Shipment Date, ETA, ATA, Container No, Shipper, Consignee, Delivery Agent, KPI Status, KPI Last Update, Invoice Status, Client O/S (INR), Client O/s > 30 days (INR), Client O/s > 60 days (INR), GP Amount (P.GP) (INR), P.GP %, Operations Remarks, Branch, Created User, BOE No., Declaration Number, BOE Type, Job Status.
**Note:** the grid shows customer outstanding in three ageing buckets (total, over 30 days, over 60 days). The page's Open Job Status and Pending Claims buttons were not clicked for their own views.

### D3. Bulk Cost Entry ("Cost Entry" dialog, opened from the Documentation home card)
**Fields (read from the dialog at full size, nothing saved):**
| Field | Type | Notes |
|---|---|---|
| Organization | dropdown | |
| Vessel Name | dropdown (with a + button) | |
| Voyage No. | dropdown | |
| Charge | dropdown | |
| Description | text | |
| Currency | text | |
| Ex.Rate | number | |
| Sale / Cost | dropdown | default Cost |
| Dr / Cr | toggle | default Dr |
| PP/CC | dropdown | default Prepaid |
| Job No. | dropdown | |
| FCY Amount | number | |
| Prorate Method | dropdown | default Chargeable Unit |
| Shipment No. | dropdown | |
| Amount (INR) | number | |
| Tax Group Code | dropdown | |
| Charge List | grid (filled by "Add Charge") | |

Buttons: Add Charge, Cancel, Save and New, Save and Close. Cancelled. Nothing saved.

### D4. CCN FWB/FHL EDI Job List (page 818)
**Search filters:** Date Range (dropdown: ATD/ETD, Created Date, Job Date), From Date and To Date (date text), Branch (lookup, default All), Flight Name, Job No. (text), Origin, Destination (lookups), MAWB No. (text). Button: Submit.
**Result columns (confirmed with rows):** Branch, Department, Flight Name, Flight Number, MAWB No, POL, ETD, POD, ETA, POF, FWB Submission, FHL Submission, Job No., Job Date, Shipment No, Status.
**Note:** FWB and FHL are the air waybill and house waybill EDI messages for Singapore customs. Submission is not run here.

### D5. CGM EDI Vessel List (page 931)
**Search filters:** Vessel Name (text), Voyage (text), Origin, Destination (lookups, default All). Button: Submit. Button: Create.
**Result:** no rows with default filters (no vessel search text). Result columns not confirmed. The page note says a vessel and voyage must exist before the CGM EDI can be downloaded.

### D6. Cargo Tracking - Air (page 906, "Air Cargo Tracking")
**Fields:** MAWB No. (text). Buttons: Track. Result is a tracking status for the MAWB, not a grid. Not run (needs a real MAWB number).

### D7. Charge Template List (page 923)
**Search filters:** Branch (lookup, default All), Template Name (text), Client (lookup, default -Select-). Button: Submit. Button: Create.
**Result:** "No data found" (no templates in this reference company). Columns not confirmed.

### D8. Container No. Upload (page 886, "Upload Container No")
A 3-step wizard: Upload Container Details (active), Summary. Buttons: Download Sample Format, Cancel, Next. The upload step needs an Excel file, so it was not run. The sample download was not used.

### D9. Container Transport Upload (page 888, "Container Transport Upload")
A wizard: Upload Container Details, Summary. Buttons: Download Sample Format, Cancel, Next. The upload needs an Excel file, so it was not run.

### D10. Export-Air and Sea Export-FCL / Sea Export-LCL
These three menu items open the All Jobs screen (D1), with its Department preset to AIR EXPORT, SEA EXPORT FULL CONTAINER LOAD, or LCL EXPORT. The filters and result columns are those in D1.

### D11. IAL EDI Job List (page 947, "CCTL IAL EDI- India")
**Fields:** Job No. (text, **required**). Button: Submit. The India ICEGATE EDI for one job. Not run.

### D12. Job Download (page 901, "Job Download")
A wizard: Origin Company / Branch Details, Job Details, Destination Company / Branch Details, Jobs List. Buttons: Cancel and the step buttons. It moves jobs from one company or branch to another. Not run.

### D13. MBL & HBL Analyzer (AI) (page 980, "MBL & HBL Analyzer (AI) List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text). Button: Submit, Upload. "No data found". Not run.

### D14. Payment Request Monitor (page 1967, "Payment Request List")
**Search filters:** From Date and To Date (date text), Created Branch (lookup), Status (dropdown, default All), Account (lookup), Payment Request No., Shipment No. (text), Type (dropdown: All, Payment Voucher Generated, Payment Voucher Not Generated, Waiting for Approval), Created By (lookup), Narration (text). Buttons: Create Payment Request, Submit. Not run.

### D15. Truck Position Upload (page 882, "Paste Truck Position Details")
A wizard: Select Truck Positions, Truck Positions Summary. Buttons: Download Sample Format, Cancel, Next. The upload needs an Excel file, so it was not run.

### D16. Update DO - Closed Job (page 1023, "Closed Job - DO Update")
**Search filters:** Date Range (dropdown: Job Date, Job Close Date), From Date and To Date (date text), HBL No., MBL No., Job No., Shipment No. (text), Branch (lookup). Button: Submit.
**Result:** no rows for 01-JAN-24 to 06-DEC-26. The grid's columns are not confirmed. The menu text says the DO No., DO Date, and DO Status are updated here for closed export jobs.

### D17. Voucher Batch Processing (page 1859, "Batch Processing")
**Search filters:** Date Range, From Date, To Date (date text), Department (lookup), Voucher No, Job No, Shipment No (text), Branch (lookup, default All), Voucher Type (dropdown, **required**: PURCHASE INVOICE, DEBIT NOTE VOUCHER, INVOICE, CREDIT NOTE VOUCHER, RECEIPT VOUCHER), A/C Name (lookup), Current Status (dropdown, **required**: CREATED, VERIFIED), New Status (dropdown, **required**), Category (lookup), Controlling Branch (dropdown: CHENNAI, MUMBAI, TUTICORIN), Created User (lookup), Prepaid / Collect (dropdown: Collect, Prepaid, Book). Button: Submit.
**Action:** the page changes many vouchers from one status to another in one click. It was not submitted with a status change, so no voucher was modified.

### R-D1. Reports - Docs: Airlinewise Shipment Count (page 854)
**Search filters:** From Date and To Date (date text), Department (dropdown, default All). Button: Submit.
**Result columns (4, confirmed with rows):** Airline Name, Airline Code, Shipment Count, Gross Weight.

### R-D2. Reports - Docs: Consol Summary Report (page 917)
**Search filters:** Date Range (dropdown: Job Date, Shipment Date), From Date and To Date (date text), Department (dropdown), Job No (text), Details (toggle). Button: Submit.
**Result:** grouped by Department (control break). The group shows: Job No., POL Name, No of Containers, No of Teu, Container Type, Origin Agent, ETA, Total Volume, Total BLs, Trans BLs, Local BLs, Trans Volume, Local Volume, Nominated Local BLs, Nominated Local Volume, FH Local Volume, FH Trans Volume, Nominated Trans BLs, Nominated Trans Volume, FH Trans BLs, FH Local BLs, Prepaid Shipments, Collect Shipments. (23 detail columns, grouped by department such as AIR EXPORT.)
**Note:** this is the export version's sibling; the Export variant (R-D3) uses the same layout with the export department preset.

### R-D3. Reports - Docs: Consol Summary Report (Export) (page 918)
**Search filters:** Same as R-D2 (Date Range: Job Date or Shipment Date, From and To dates, Department, Job No, Details). Button: Submit.
**Result columns:** Same 23 columns as R-D2 (confirmed in the screenshot), grouped by department.

### R-D4. Reports - Docs: Container Activity List (page 853, "Container activity/location list")
**Search filters:** Date Range (dropdown, "Job date"), From Date and To Date (date text). Button: Submit.
**Result (retry with 01-JAN-26 to 06-DEC-26):** rows and columns loaded. The page redirected to page 856. Result columns (31, confirmed): Job No., Subjob No., Vessel No., POL Code, POD Code, CMR, RPT, Truck Way No., Reach Final Dest, Job date, POD ETA, Consignee address, Delivery agent, Remarks, Blm onboard date, Place of delivery / Destination, Carrier name, Client name, Actual seal, Gross weight, Truck No., Truck type, Vessel Name, Commodity, Container No., Driver Name, Truck Type, Remarks, Sail, Exit Date, Shipped On Board.
**Note:** the grid includes consignee addresses and driver names. Only the field names are recorded here.
**Note:** the first attempt (01-JAN-24 to 06-DEC-26) stayed in a loading state; the narrower 2026 range returned data.

### R-D5. Reports - Docs: Container Inventory Based On Origin Agent (page 862)
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Overseas Agent (dropdown, default -Select-). Button: Submit.
**Result columns (confirmed with rows, 5 shown):** Container Type, Import Job, Import Job Date, Container No, Container Size, Import BL No., Import POL, Import POD, Free Days, Discharge Date, Do Date, Import Full Out Date, Deport In Date, Cntr Avl Status, Cntr Status, Empty Container Return Date, Detention Days, Detention Amount, Export Job No., Export Job Date, Export BL No, Export POL, Export POD, Vessel, Voyage, ETD, Shipper, Booking Party, POD Agent, Terminal Date, Remarks.

### R-D6. Reports - Docs: ETA Followup (page 868, "ETA Follow Up Report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Department (dropdown, default All), Client (lookup, default All), Job No (text). Button: Submit.
**Result columns (confirmed with rows, 29 data columns):** POL Name, POL ETD, POD Name, POD ETA, Branch Name, Job No, Subjob No, Shipment No., Job Date, Client, Department, Service Type, BL No, Shipper, Consignee, Sales Person, Vessel/Flight Name, Voyage/Flight No, No of Pcs, G.Weight, Volume, Container Type, POR Name, Origin Agent, Delivery Agent, Notify1, Place of Delivery, Remarks, MBL/MAWB No.

### R-D7. Reports - Docs: ETD Followup (page 869, "ETD Follow Up Report")
**Search filters:** Same as R-D6 (Date Range, From and To dates, Department, Client, Job No). Button: Submit.
**Result columns (confirmed with rows, 28 data columns):** Job No, Subjob No, Shipment No., BL No, Job Date, Client, Department, Service Type, POR Name, POL Name, POD Name, POL ETD, POD ETA, Place of Delivery, No of Pcs, G.Weight, Volume, Container Type, Shipper, Consignee, Sales Person, Vessel/Flight Name, Voyage/Flight No, Origin Agent, Delivery Agent, Notify1, Remarks, MBL/MAWB No.
**Difference from ETA Followup (R-D6):** the ETD list leads with Job No and omits Branch Name. It shows POL ETD and POD ETA in its place.

### R-D8. Reports - Docs: Job Check List (page 852, "Job Check List Report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Department (dropdown, default All), Client (lookup), Sales Person (lookup), Status (dropdown, default All), Job No (text). Button: Submit.
**Result columns (confirmed with rows, 25 data columns):** Job No, Subjob No, Job Status, BL / HAWB No, MBL / MAWB No, Client Name, Shipper, Orgin Agent, Delivery Agent, Carrier Agent, Consignee, Notify1, Notify2, POR Name, POL Name, POL ETD, POD Name, POD ETA, POF Name, POL ATD, POL ATA, Pcs, Volume, Gweight, Salesperson.
**Note:** this is a checklist for each job, with actual dates (ATD, ATA) added beside the planned ones.

### R-D9. Reports - Docs: Job DSR Report (page 951, "Job DSR Report")
**Search filters:** Date Range (dropdown: Job Date, ATD/ETD, ATA/ETA, Created Date, B/L Date, Shipment Date), From Date and To Date (date text), Department (dropdown), Job No (text). Button: Submit.
**Result columns (confirmed with rows, 40 data columns):** Job No, Suppliers Ref No., Item No, Grade Name, Batch, Supplier, Quantity In Kg, Incoterm, MoPI, Cont. Qty., Type, Departure Port, Destination Port, Transfer PO #, SI Received, Agent Allocated, Cont Loading Date, Fumigation Started, Fumigation Completion Date, Shipping Line, Vessel, Voyage, Port Delivery Date, Loading On Vessel Completed Date, Vessel Departure Date, Expected Date of Arrival, Vessel Arrival At POD, Carrier Booking Ref, Remarks, Container Duration After Receiving Si And Loading #days, Container Duration after loading from the Factory #days, Container Duration after Fumigation #days, Container Duration after port delivery #days, Expected Ocean Transit Time, Early/Delayed Arrival day, Risk Category, Comments, SCAC Code, Freight Booking Number, Master Bill of Lading.
**Note:** this is a supplier-level cargo tracker. It shows fumigation, port delivery, and transit timing, which the other DSR reports do not.

### R-D10. Reports - Docs: Load List for Vessel (page 872, "Load List for Vessel Report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Vessel (dropdown, default All), Carrier (dropdown, default All), Job No (text). Button: Submit.
**Result columns (confirmed with rows, 10 columns):** Job No, Job Date, Job Status, MBL No, Destination, Agent, ETD, Vessel, Voyage No, Carrier.

### R-D11. Reports - Docs: KPI - Shipment/Job Status Update (page 927, "List of Shipment With KPI")
**Search filters:** Date Range (dropdown: Job Date, ATD/ETD, ATA/ETA, Created Date, B/L Date, Shipment Date), From Date and To Date (date text), Shipment No., Job No, HBL / HAWB No. (text). Button: Submit.
**Result columns (confirmed with rows, 30 data columns plus an Update button per row):** Shipment No., Shipment Date, Job No., Job Date, Branch, Department, Client, Broker, Carrier, Sales Person, Operation Person, HBL / HAWB No., POR Code, POR Name, POL Code, POL Name, POD Code, POD Name, ETA, INCO Terms, No of Pcs, Gross Weight, DO Collected Date, Bayan No., Initial Bayan Date, Inspection Date, Customs Duty Paid Date, Clearance Date, Delivery Date, Remarks.
**Note:** this is the import customs milestone tracker. Each row's Update button records a step. The Update button was not used.
**Difference from the KPI Report (R9):** R9 is a per-department KPI checklist. This screen tracks customs dates for a shipment.

### R-D12. Reports - Docs: Loss Profit Job List (page 1325)
**Search filters:** Date Range (dropdown: Job Close Date, Job Date), From Date and To Date (date text), Organization (lookup, default All), Job Status (dropdown, default All: Created, Opened, Validated, Activity Completed, Prorated, Closed, Cancelled, Re-Opened, Ready to Invoice, Exit, MOFAIC, Customs), Sales Person (lookup), Branch (lookup), Job No. (text). Button: Submit.
**Result:** no rows over 01-JAN-24 to 06-DEC-26 with the default filters. Columns not confirmed. The menu text says it lists jobs where cost is booked but sale is not, which may explain the empty result.

### R-D13. Reports - Docs: Nomination / Salesperson Report Details (page 915)
**Search filters:** Date Range (dropdown: Job Date, Shipment Date), From Date and To Date (date text), Department (dropdown, default All), Job No, Shipment No. (text), Flag (dropdown, default -All-), Nomination Agent (lookup), Salesperson (lookup). Button: Submit.
**Result columns (confirmed with rows, 22):** Origin Agent, POL Country, POL Name, Department, Job No., Job Date, Shipment No., Shipment Date, PO NO#, Salesperson, Client, Shipper, Consignee, POD Name, Booking Volume, Booking Weight, Volume, G.Weight, Chargeable Unit, Mode, FCL / LCL, EXIM.

### R-D14. Reports - Docs: Nomination / Salesperson Report Summary (page 916)
**Search filters:** Same as R-D13 (Date Range, From and To dates, Department, Job No, Shipment No., Flag, Nomination Agent, Salesperson). Button: Submit.
**Result columns (confirmed with rows, 8):** Department, Salesperson, Chareable unit, EXIM, BKG Chareable Unit, AIR/FCL/LCL, Category, Dept Code.
**Note:** the rows look like one row per shipment, with no grouping of totals. The page shows "1 - 100" (100 rows per page).

### R-D15. Reports - Docs: Pending DO Report (page 873, "Pending Do Report")
**Search filters:** Date Range (dropdown), From Date and To date (date text), Client (lookup, default All). Button: Submit.
**Result columns (confirmed with rows, 11):** Job No, Subjob No, Job Date, B/L No, B/L Date, Client, Department, POL Name, POD Name, Vessel / Flight Name, Vessel / Flight No.
**Note:** lists import jobs whose delivery order (DO) is still pending.

### R-D16. Reports - Docs: Sailing Followup (page 875, "Sailing Followup Report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Client (lookup, default All), Job No (text). Button: Submit.
**Result columns (confirmed with rows, 9):** Job No, Job Date, Client, ETD, ETA, Origin, Destination, Vessel, Voyage.

### R-D17. Reports - Docs: Shipment/Job KPI Activity List (page 897, "KPI Shipment Activity")
**Search filters:** Date Range (dropdown: Job Date, ATD/ETD, ATA/ETA, Created Date, B/L Date, Shipment Date), From Date and To Date (date text), Branch, Client, Sales Person (lookups, default All), Department (dropdown), Job No., Shipment No. (text). Button: Submit.
**Result columns (confirmed with rows, 29 data columns plus a row link):** Job No., Job Date, Shipment No., Job Status, MBL No., BL No., Vessel/Flight Name, Vessel/Flight No., POR, POL, POD, POF, ETD, ETA, Remarks, Created On, Freight Terms, Carrier Booking No., Booking Confirmed On, Booking on (USD), Packing List on, SI/BL Submitted on, Draft Received On, Draft Confirmed on, Invoice Requested on, Invoice Paid On, OBL Released on, Submission Date on, Doc Cutoff On.
**Note:** the page loaded slowly (over 20 seconds), but the data came back.

### R-D18. Reports - Docs: Tonnage Report Air (page 905, "Tonnage Report - Air")
**Search filters:** Date Range (dropdown: Shipment Date, Job Date, ATD/ETD, ATA/ETA), From Date and To Date (date text), Department (dropdown: All, AIR EXPORT, AIR IMPORT), Client, Status (lookups/dropdowns), Job No., MAWB No., HAWB No. (text), Group Type (dropdown: ALL, Shipperwise, Consigneewise, Delivery Agentwise, Salesperson, Airline), Origin, Destination (lookups), Branch (dropdown: All, CHENNAI, MUMBAI, TUTICORIN). Buttons: Submit, Download.
**Result columns (confirmed with rows, 39):** Branch, Job No., Shipment No., Shipment Date, Department, Subjob No., MAWB No., HAWB No., ATD, ATA, Origin, Destination, Flight Name, Flight No., Freight Terms, G.Weight, C.Wgt, P.Sale, P.Cost, P.GP, A.Sale, A.Cost, A.GP, No. of Invoice, Void Invoice Count, No. of Purchase Invoice, Void Purchase Invoice Count, Shipper Code, Shipper Name, Consignee Code, Consignee Name, Origin Agent Code, Origin Agent Name, Delivery Agent Code, Delivery Agent Name, Notify1 Code, Notify1 Name, Document Agent Code, Document Agent Name.
**Note:** the page shows 15 rows at a time, with Next for more. The Download button exports the report and was not used.

### R-D19. Reports - Docs: Tonnage Report Sea (page 904, "Tonnage Report - Sea")
**Search filters:** Date Range (dropdown: Shipment Date, Job Date, ATD/ETD, ATA/ETA), From Date and To Date (date text), Department (dropdown: All, LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTAINER LOAD, SEA IMPORT FULL CONTAINER LOAD), Client, Status (dropdown, default All), Job No., MBL No., BL No. (text), Group Type (dropdown: ALL, Shipperwise, Consigneewise, Delivery Agentwise, Salesperson, Carrier), Origin, Destination (lookups). Button: Submit, Download.
**Result columns (confirmed with rows, 46):** Job No, Job Status, Shipment No, Shipment Date, Department, Subjob No., MBL No., BL No., ATD, ATA, Onboard Date, Origin, Port of Loading, Destination, Vessel Name, Voyage No., PP/CC, No of Pcs, G.Weight, Volume, Chargeable Unit, Container, Twenty Foot, Forty Foot, P.Sale, P.Cost, P.GP, A.Sale, A.Cost, A.GP, No. of Invoice, Void Invoice Count, No. of Purchase Invoice, Void Purchase Invoice Count, Shipper Code, Shipper Name, Consignee Code, Consignee Name, Origin Agent Code, Origin Agent Name, Delivery Agent Code, Delivery Agent Name, Notify1 Code, Notify1 Name, Document Agent Code, Document Agent Name.
**Note:** the search returns 6,450 rows over the wide range. The page shows 15 rows at a time. Download was not used.

### R-D20. Reports - Docs: Despatch Report (page 870, "Despatch Report List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text). Button: Submit.
**Result columns (confirmed with rows, 8):** Job No, Date, MBL No, BL No, Carrier, 1st Original Sent To, 2nd Original Sent To, 3rd Original Sent To. The three "Original Sent To" fields record who received each original Bill of Lading.

### R-D21. Reports - Docs: Container Transaction and Storage (page 945, "Container Transaction and Storage report")
**Search filters:** Import Job Date (dropdown), From Date and To Date (date text), Job No., Container No. (text). Button: Submit.
**Result:** with the defaults over 01-JAN-24 to 06-DEC-26, no rows and no column headers were shown. Result columns not confirmed.

### R-D22. Work In Progress (menu card; opens the Job List screen)
**Result:** opens the same screen as Job List (R8 in Customer Service, and D1 in Documentation). Its menu text says it lists jobs from "opened" to "closed", but the card opened the plain Job List. Same fields as R8.

## HR

### H1. Employee Master (`EMP_LIST`, "Employees List"): search and Create form
**Search filters:** Name (text), Branch (lookup), Status (dropdown: All, Active, Invalid, Block). Button: Submit, Create.
**Result columns (from the earlier list read):** Branch, Name, Code, Type, Designation, Department, Birth Date, Employment, Gender, Grade, Join Date, Mobile, Status.

**Create / Employee Profile form (page 1622), read on all 10 tabs, nothing saved:**
- Profile header: Code (text, required), Name (text, required), Branch (lookup, default MUMBAI), Status (dropdown, required, default Active), Display Name (text, required), Employee Type (dropdown, required), Employment Status (dropdown), Designation (dropdown), Department (dropdown), Department Head (lookup).
- **Show All / Personal Details:** First Name, Middle Name, Last Name, Date of Birth (date), Mobile No, Phone No, Email ID, Personal Website, Gender (dropdown, default Male), Marital Status (dropdown), Nationality (text).
- **Leave Details (number of days):** Annual Leave, Casual Leave, Emergency Leave, Sick Leave, Other Leaves.
- **Employee Details:** Office Mobile No, Office Phone No, Office Email ID, Date of Join (date), Grade, MOL ID, Bank Routing Code, IBAN No, Remarks (text), Role's (a two-list selector of modules: Accounts, Administrator, Customer Service, Documentation, HR, Management, Masters, Operations, Quotation, Sales, and more). This is where module access is set, which matches the UserModuleAccess table.
- **Education Details:** a grid with an Add button (empty).
- **Address:** a grid with an Add button (empty).
- **Documents:** a grid with an Add Documents button (empty).
- **Work Experience:** a grid with an Add button (empty).
- **Account Details:** a grid with an Add button (empty).
- **Bank:** a grid with an Add button (empty).
- **Salary:** Batch Code (text, default the user's email), and a grid with Earnings, Deductions, Net Amount; Add button.
- Right-hand record sidebar: Comments, Follow Up, Attachments, References, Tags, Links, Likes, Complaints, Video Call, History.
- Buttons: Back, Save. Not saved.

### H2. Leave Request (`LEAVE_REQUEST`, "Leave form List")
**Search filters:** Date Range (dropdown, default Requested Date), From Date and To Date (date text, default today and +1 year), Branch (lookup). Three tabs: Leave Applied / Pending, Leave Approved, Leave Rejected / Cancelled. Button: Submit, Create.
**Result columns (Leave Applied / Pending, confirmed with rows, 01-JAN-24 to 06-DEC-27):** Name, Branch, Report (row link), Leave Period Requested From, Leave Period Requested To, No of Days, Date of Return To Work, Type of Leave, Leave Status, Contact Detail, Leave Approved From, Leave Approved To, CL Available Days, Balance Leave Entitlement.
**Other tabs:** Leave Approved and Leave Rejected/Cancelled both returned no data for the same range.
**Create "Leave form edit" dialog, read without saving:** Name (employee lookup, required), Branch (lookup, required, default MUMBAI), Leave Period Requested From (date, required), To (date, required), No of Days (number), Date of Return To Work (date), Type of Leave (dropdown, default Casual Leave), Salary Advance Required (Yes / No toggle, default No), Contact Detail (multi-line text), Department Head (lookup), Leave Status (dropdown, required, default Applied), CL Available Days (number), Annual Available Days (number), Remarks (multi-line text). Buttons: Cancel, Save. Cancelled.

### H3. Pay Roll (`PAY_ROLL`, "Pay Roll List"): Create (Payroll) form
**Search filters:** Employee Name (dropdown), Salary Month (dropdown, monthly periods from Nov 2021 to Sep 2026), Salary Date (date text). Buttons: Submit, Prepare Payroll, Copy Payroll, Create.
**Result columns:** the 25 columns recorded earlier (Code, Employee Name, Designation, Department, Branch, Salary Month, Salary Date, DOJ, UAN No, PAN No, Bank Name, Account Name, No. of CL, No. of PL, No. of SL, No. of Working Days, Earnings, Deductions, Salary Amount, Currency, Dr/Cr, Payment Type, Pay Name, Cheque/ref No, Cheque/ref Date, Voucher No., Remarks).
**Create "Payroll" form (page 1635), read without saving:** Employee Name (lookup, required), Salary Date (date, required), No of PL (number), Dr / Cr (dropdown, required, default Dr(+)), Payment Type (dropdown, default Cash), Remarks (multi-line text), A/c Name (dropdown), Salary Month (text), No of SL (number), Currency (text, required, default INR), Branch (dropdown, required), No of CL (number), No Of Working Day (number), FCY Salary Amount (number). Buttons: Back, Save, Reports. Not saved.

**Prepare Payroll (opens "Generate WPS"), read without submitting:** Branch (dropdown), Salary Month & Year (dropdown), Employer MOL No. (required), Bank routing code of Employer (required), Employer Narrative / Reference (text). Submit generates a WPS salary file, so it was not run.
**Copy Payroll (opens "Copy employee salary"), read without copying:** Period (dropdown), Salary Date (date, default today), a grid "Employee salary list", and a Copy button. Copy would write salary rows, so it was not run.

### H4. Salary Ledger Upload (`SALARY_LEDGER_UPLOAD`, "Salary Ledger List")
**Search filters:** Branch (dropdown, default -Select-), Salary date (dropdown), Employee (lookup, default All). Button: Submit, Upload.
**Upload wizard (3 steps: Salary Details Upload, Salary Details Upload List, Salary Details Upload Summary), step 1 read without uploading:** CSV Template file (file chooser, required), Salary Date (date, required, default today), Period (dropdown, required), Currency (fixed INR), Ex.Rate (number, required, default 1), Category (dropdown, default GENERAL), Division (dropdown), Narration (text), Remarks (multi-line text). Buttons: Cancel, Download Sample Format, Next. Cancelled.

### H5. Reports - HR
**Annual Leave Report (`ANNUAL_LEAVE_REPORT`, page 1643):** filters Branch (dropdown), Status (dropdown: All, Active, Invalid, Block), Name (lookup). Result columns (confirmed with rows, 20): Branch, Code, Name, Status, Department, Designation, Joining Date, Allowance, Basic Salary, Total Salary, Last Leave From, Last Leave Upto, Last Duty Resume Date, Leave Salary Paid Upto, Accured Gratuty, Accrued Leave Days, Accrued Leave Salary, Mobile, Remarks, Leave History. (Personal and salary values are not recorded here.)
**Documents Summary (`EMP_DOCUMENT`, page 1632, "Documents Expiry Summary"):** filters From Date, To Date (date text), Document Type (dropdown, default --Select--). Button: Submit. The wide range 01-JAN-24 to 06-DEC-27 returned no rows. Result columns not confirmed.

**HR module status:** Employee Master (list and Create with 10 tabs), Leave Request (list and Create), Pay Roll (list and Create), Salary Upload (step 1), Annual Leave Report, and Documents Summary are read. HR is complete except for the empty-data gaps noted above.

## Quotations

### Q1. All Quotations (page ALL_QUOTATIONS, "All Quotations")
**Filters:** Date Range (dropdown), From Date, To Date (default today), Client, Branch, Sales Person, Quote Status, Department, Quote No, Created User, Origin, Destination, INCO Terms, Carrier, Container Type. Buttons: Create, Submit.
**Result columns (confirmed with rows, 45+ columns):** Link (edit), Client, Branch, Quote No, Date, Status, Latest Comments, Report, Department, Origin, Destination, Valid From, Valid To, Created User Name, Sales Person, INCO Term, Carrier, Remarks, Shipment No., Job No., No.of Pcs, G.Weight, Volume, P.Sale, P.Cost, GP, GP%, Shipper Name, Consignee Name, Shipment Status, ETD, ETA, Origin Agent, Destination Agent, Enquiry No, Vessel/Flight Name, Voyage/Flight No, Place Of Delivery, POL Country.
**Status values seen:** CREATED (sample rows).
**Create not used.**

### Q2. Online Tariff Master (page ONLINE_TARIFF, "Online Tariff Master List")
**Filters:** search box only. Button: Create. **Result columns (1 row confirmed, get_page_text):** Branch, Department, Organization, Line No, Status, Description, OFD, INCO Term, Unit, Qty From, Qty To, Origin, Destination, Sale, Sale min, Sale max, Remarks. (Corrected: the page header reads OFD, not CBD or %; the row link is in the first column.)

### Q3. Zip Distance Master (page ZPD_LIST, "Zip Distances List")
Search box, Rows selector, and Options; no Create button. Loaded (get_page_text, 10 s wait) with no rows and no column headers, so the columns are not confirmed. The reference data has no zip-distance records shown.

### Q4. Vendor Quotation Analyzer (AI) List (page 1, "Vendor Quotation Analyzer (AI) List")
**Filters:** Date Range (dropdown), From Date and To Date (default today). Buttons: Back, Upload, Submit. Initial view: "No data found." Submitted with From Date 01-DEC-26 (To Date today): "No data found." (get_page_text, page 972 "Vendor Quotation Analyzer (AI) Report"). Columns not confirmed. Upload was not used.

### Q5. Reports - Quotation (1 tile: "All Quotations Chargewise")
**Filters:** Date Range, From Date, To Date, Client, Branch, Sales Person, Quote Status (dropdown, default All), Department (default All), Quote No, Created User, Origin, Destination, INCO Terms, Carrier, Container Type. Submit.
**Result columns (confirmed with rows, get_page_text, 5 rows shown):** S.No., Client, Branch, Quote No, Date, Status, Latest Comments, Report, Department, Origin, Destination, Valid From, Valid To, User Name, Sales Person, INCO Term, Carrier, Remarks, Shipment No., Job No., No of Pcs, G.Weight, Volume, Ocean Freight, Agency Fee, Custom Clearance Fee, Chc Charges, BL Fee, ENS / ACD / AFR, Transportation Charges, Solas Admin Fee, Goods And Service Tax 18%, Other Charges, HBL No.
**Filters (get_page_text):** Client, Branch, Sales Person, Quote Status (values: All, Created, Draft, Verified, Pending, Approved, Confirmed, Sent for review, Quoted, Follow-up 1, Follow-up 2, Follow-up 3, Cancelled, Lost, Budgetary, Floated, No response), Department (All, AIR EXPORT, AIR IMPORT, LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTANER LOAD, SEA IMPORT FULL CONTANER LOAD, TRANSPORTATION), Quote No, Created User, Origin, Destination, INCO Terms, Carrier, Container Type, Date Range, From Date, To Date. Submit.

## Verification log (second pass, get_page_text)

Confirmed against the page text, with corrections made:
- Airport: columns are Name, Status, Code, IATA, ISO, EDI, Country, Region, Zone, Remarks. (Corrected: the earlier notes had ICAO and Locality, which are not on the page.)
- Attachment Search: filter labels corrected (see entry above).
- Blocked Organization List: column list corrected to the full header set (see entry above).
- Container Type: columns confirmed; header reads "Max Wight" on the page.
- Country: columns confirmed.
- Currency: columns confirmed; the label is "Number to Basic" (corrected from "Number to Text").
- Category Master: 37 rows, columns Code, Name, Status, Master, Remarks.
- Designation: 3 rows, columns Code, Name, Status, Remarks.
- Division: 4 rows, columns Code, Name, Status, Remarks.
- Landport: 8 rows, columns Code, Name, Type, Country, Region, Zone, Remarks.
- Organization Group List: 10 rows, columns Code, Name, Type, Remarks.
- Pack: 10 rows, columns Code, Name, Status, Remarks.
- Master List tile descriptions: all 37 tile names match the list in this file.

Confirmed in the resumed session (page text): Seaport (11 columns as listed: Code, Name, Status, IATA, ISO, EDI, Country, Region, Zone, Type, Remarks), Sales Call Activity (Line No, Display Name, Status, Return Value; 10 rows), Vessel List (3 rows; columns as listed), Region (no rows at default; Create only).

Also confirmed in the resumed session by page text: Ports, Rate Basis, Storage Slab (no rows), Tracking Users (no rows), Voyage (no data), WhatsApp SMS History (no data; filters listed), Favorites (no rows), Port Clause Map (no data), Contacts Search (14 columns), Container Inventory (filters and columns), Notifications (no rows), Organization master (31 columns; corrected). Address Search was confirmed from a screenshot only (Table Name, Name, Type, Status, Address, Phone, Fax, Email, Mobile).

Management and Quotations, checked by page text in this pass: User Access (11 columns, 6 rows), Data Backup Export (categories and history), Client Wise Profitability (header only; grid did not load in the text read, columns from the earlier screenshot), TradeLane (filters corrected: POR and POF), All Quotations Chargewise (full 32-column list and status/department filter values), Online Tariff (corrected: OFD column). Sales, checked by page text: Client Request List (Port column corrected), Sales Dashboard (date options and button names corrected).

Checked by page text in the later pass: Consolidated Profitability (three voucher sections, corrected), Departmentwise Monthwise pivot (filters and pivot labels corrected), Top-N (Department and Job filters added), Call Sheet, Lead, Shipment List - Sales (filter and status values), and all 11 Reports - Sales filter forms (corrections to Call History, Lost Client, Salesperson Job Profitability, Format1, Voucher, A/R Aging).

Resolved in the last pass (screenshot-checked after the grid loaded): Client Wise Profitability grid (9 columns, matches), Salesperson Profitability grid (10 columns and total row, matches), Salesperson Performance with Departmentwise (10 columns, matches; 58 rows), Weekly and Monthly tabs (Job Details and Salesperson Call Sheet empty; A/R, A/P, and Bank/Cash checked), Sales Dashboard buttons (A/R Receivables Ageing has rows; Closed Job, Job Summary, Open Enquiry, Open Leads, and GP Summary show no rows), and Visiting Card (no data; page checked).

Still open: the Salesperson Performance (plain) report's grid tabs (Call List, New Client List, Shipment List, Outstanding) were checked as empty headings only; Rate Charges (Tariff Sheet) and Sales Budget show no rows and only a Create button; Sales Call Dashboard's Salesperson Wise Target panel showed no data.

Session note: at about 6:57 PM the reference app showed a session warning: the session ends at 7:00:53 PM and cannot be extended. Verification stopped there. Logging in again needs the user.

## Create forms (opened to read, cancelled, nothing saved)

Method: list page, then Create, then read the fields from a screenshot, then navigate away without Save. Nothing was entered or saved.

- **Activity Edit (Activity Master):** Code* and Name* (required); Type (default Container); Status (default Active); Department (two-list picker); Organization (lookup); Previous Activity and Next Activity (dropdowns); Remarks. Buttons Cancel, Save.
- **AWB Stock Allocation (AWB Stock Master, button Create):** not a master form. It allocates AWB stock. Fields: Airline (dropdown), Client (dropdown). Two panels: Allocate (Search, Rows, Options, Allocate button) and De-Allocate (De-Allocate button). Buttons Cancel, Help.
- **Airport Details (Airport):** Code* and Name* (required); BL Name; Status (default Active); IATA Code; ISO Code; EDI Code; Country (dropdown); Region (dropdown); Zone (dropdown); Type (two-list picker: Air, Land, Sea); Remarks. Buttons Cancel, Save.
- **City Details (City Master):** City Code*, Name*, Country* (dropdown), Status* (default Active); State Code; State Name; District Code; District Name; Time-Zone (dropdown); Remarks. Buttons Cancel, Save.
- **Clause Master Edit:** Clause Code* and Name* (required); Status (default Active); Description; Carrier* (dropdown); Clause Type* (dropdown); Stamp Identifier; Remarks. Buttons Cancel, Save.
- **Container Type Details:** Code* and Name* (required); Type Code (default BOX); Status* (default Active); Size; Interior Width, Height and Length (Mtr); No of TEU; Is High Cube (default No); Volume In CBM; Volume In CFT; ISO Code; MPCI ISO Code; EDI Code; Gross Weight (Kg and Lb); Tare Weight (Kg and Lb); Payload Weight (Kg and Lb); Remarks. Buttons Cancel, Save.
- **Country Details:** Code* and Name* (required); Short Name; Status* (default Active); Region (dropdown); AWB Currency (dropdown); Local Currency (dropdown); Dialing Code; ISO Alpha3 Code; ISO UN M49 Code; Remarks. Buttons Cancel, Save.
- **Designation Details:** Code* and Name* (required); Status* (default Active); Remarks. Buttons Cancel, Save.
- **Division Details:** Division Code* and Division Name* (required); Status* (default Active); Remarks. Buttons Cancel, Save.
- **HS Code Edit:** Code* and Name* (required); Record Status* (default Active); Section; Chapter; Heading; Subheading; Unit; Remarks. Buttons Cancel, Save.
- **Landport Details:** Code* and Name* (required); Status* (default Active); BL Name; IATA Code; ISO Code; EDI Code; Country Code (dropdown); Region (dropdown); Zone (dropdown); Type List (two-list picker: Air, Land, Sea); Remarks. Buttons Cancel, Save.
- **Organization Group Details:** Code* and Name* (required); Type (default AGENT); Website; Status* (default Active); Remarks. Buttons Cancel, Save.
- **Pack Details:** Code*, Pack Name*, Pack EDI Code* (required); Status* (default Active); Remarks. Buttons Cancel, Save.
- **Clause Port Map Edit:** Clause* (dropdown), Port Code* (lookup), Status* (default Active), Remarks. Buttons Cancel, Save.
- **Port Edit (Ports):** Port Code* and Port Name* (required); BL Name; Status* (default Active); IATA Code; ISO Code; BL No Prefix; EDI Code; Country (dropdown); Region (dropdown); Zone (dropdown); Type (two-list picker: AIR, LAND, SEA); Remarks. Buttons Cancel, Save.
- **Rate Basis Details:** Code* and Name* (required); Language Name; Status* (default Active); EDI Code; Calculation Method (text); Type; Container Type (dropdown); Remarks. The form lists the available formula fields (for example BLP_VOLUME, BLP_GWEIGHT, BLP_CHARGEABLE_UNIT, BLP_NO_OF_PCS, BLP_NO_OF_PALLET, BLP_NO_OF_TEU, BLP_NO_OF_20FT, BLP_NO_OF_40FT). Buttons Cancel, Save.
- **Organization (Create, four-step wizard, "Create Organization"):** step 1 Organization Name: Name* (required), Language Name, Country* (dropdown), VAT / TRN No., Primary Type (default AGENT), Browse Logo, Website, Remarks; a Search button beside the name. Steps: Organization Address, Organization Category, Confirm Organization. Buttons Cancel, Next. The separate "Create Using GSTIN" button opens a GSTIN lookup form (Branch*, Sales Person*, Primary Type (default Client), Company Details, Primary Address, Additional Address; Cancel, Save). Not used.
- **Region Details:** Region Code* and Region Name* (required); Status* (default Active); Remarks. Buttons Cancel, Save.
- **Sales Activity:** Line No* (required); Status* (default Active); Display Name* and Return Value* (required). Buttons Cancel, Save.
- **Seaport Details:** Code* and Name* (required); Status* (default Active); BL Name; IATA Code; ISO Code; EDI Code; Country (dropdown); Region (dropdown); Zone (dropdown); Type (two-list picker: Air, Land, Sea); Remarks. Buttons Cancel, Save.
- **Storage Slab Edit:** Status* (default Active); Branch; Department; Organization / CFS / Carrier; Effective Date; Expiry Date; Charge Description* (dropdown); Unit; Container Unit; Sale Currency; From (Day); To (Day); Sale Rate; Sale Minimum; Is Rate From Beginning (checkbox); Is Storage Per Day (checkbox); Hsn Type; Breakdown type (dropdown); Volume; Gross Weight (Tons); Remarks. Buttons Cancel, Save.
- **Tracking Users (User Edit, tabbed):** tabs Profile, Localization, Change Password, Role, Rights, Restrictions, IP Address. Profile fields: User Name* (pre-filled with the logged-in user; not recorded here), Display Name*, First, Middle, Last Name, DOB, Website, Password (pre-filled, masked), Status* (default Active), Browse Photo, Home Page No, About User. Buttons Cancel, Save.
- **Vessel Edit:** Code* and Name* (required); Vessel ID; Status* (default Active); Type; Vessel Nationality (dropdown); Built On Year; IMO No; Size; Draught; Draught Weight; Gross Tonnage; Net Tonnage; Owner; Manager; Place of Build; Builder; Callsign; Remarks. Buttons Cancel, Save.
- **Voyage Master Edit:** Voyage Code* and Vessel Name* (required); SME Account Name* (required); Status (default Active); Remarks; Exception Charge List (two-list picker with a long list of charge names and codes). Buttons Close, Save.
- **Zone Details:** Zone Code* and Zone Name* (required); Status* (default Active); Remarks. Buttons Cancel, Save. (The Zone list behind the dialog still shows the billing-style table noted earlier.)
- **Contacts Search:** no Create button on this list (search, Rows, Options only).
- **Sales Call Sheet (Create, page CALL_SHEET form):** Sales Person* and Activity* (required); Sales Person Remarks* (required); Client; Territory / Area; Client Category / Potential; Client Profile / Business; Latitude / Longitude (with a View Map link); Call Date (default now); Contact Name; Contact No; Address; Email To; Email Cc; Services; Plan type (dropdown); Status (default Active); Grade; Followup (default No). Buttons Create Client, Back, Save. (Create Client opens a client form; not used.)
- **Sales Lead Details (Create):** Client*, Email To*, Salesperson Email ID* (required); Address; Email CC; Website; Contact No; Status* (default Enquiry); Followup Date* (default 13-DEC-26); Remarks; Services* (two-list picker: AIR EXPORT, AIR IMPORT, LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTAINER LOAD, SEA IMPORT FULL CONTAINER LOAD, TRANSPORTATION); Country (dropdown); Contact Person Name; Action. Buttons Back, Save.
- **Rate Charges (Tariff Sheet, Create):** Rate Type (default General); Sale / Cost* (default Sale); Owner*, Client*, Carrier* (lookups, default All); Tariff Mode* (default General); OFD Type* (default Origin); Charge Description* (lookup); Rate (default All); Origin; Destination* (default All); Routing Port; Transhipment Port; Currency*; Prepaid / Collect* (default Prepaid); Currency Rate; Quantity; Quantity Amount; Currency Amount; Local Amount; Dr / Cr (default Cr); Minimum; further fields below. Buttons Cancel, Save.
- **Sales Budget (Create):** Salesman* and Date* (required); Frequency* (default Weekly); Department; Region; Port of Receipt; Port of Final Destination; Carrier; Client; No Of Shipment; No of 20; No of 40; No of TEU; Volume; Weight; Sale Local Amount; Cost Local Amount; GP Local Amount; Sale USD Amount; Cost USD Amount; GP USD Amount; Remarks. Buttons Cancel, Save.
- **Bookmark Edit (Favorites > Add):** Name* and URL* (required); Tags; Remarks. Buttons Cancel, Save. (Favorites' Report Bookmark button opens a list picker for report bookmarks; it was cancelled.)
- **Create Quotation (wizard, All Quotations > Create):** step 1 asks the quotation type: AIR EXPORT, AIR IMPORT, LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTAINER LOAD, SEA IMPORT FULL CONTAINER LOAD, TRANSPORTATION. Later steps: Port Details, Container / Consignment, Charge Details, Summary. Cancel button.
- **Online Tariff Edit (Create):** Line No (auto); Status* (default Active); Branch*; Department*; Organization (lookup); Charge*; Description*; Unit*; OFD Type (dropdown); INCO Term (dropdown); Carrier; Qty From*; Qty To; Origin Agent; Destination Agent; Nomination; Origin; Destination; Origin Remarks; Destination Remarks; Routing Port; Routing Remarks; Transhipment Port; Transit Time; PP / CC* (default Prepaid); Effective From*; Expiry Date*; Remarks. Sale section: Dr / Cr (default Cr(+)), Currency, FCY Amount, Minimum, Maximum. Cost section: Vendor, Currency, FCY Amount, Dr / Cr (default Dr(+)), Minimum, Maximum, Reference No, Reference Date. Buttons Cancel, Save.
- **Currency Details:** Code*, Currency Name* (required); Status* (default Active); Decimal Places*; Number To Basic; Short Name; Symbol; Prefix; Suffix; Icon; EDI Code; Language Prefix; Language Suffix; Language Prefix Addon; Language Suffix Addon; Remarks. Buttons Cancel, Save.
- **Commodity Edit (Commodity Master):** Code*, Name*, Status* (default Active), Type (default Group); Hazardous, Perishable, Flammable, Timber (each Yes/No, default No); Reefer Min Temperature; Maximum Temperature; Container Ventilation (Yes/No, default No); NMFC Class; Remarks. Buttons Cancel, Save.
- **Container Inventory (Container Inventory List):** Status* (default Active); Container No.*; Container Type* (dropdown); Container Status* (dropdown); Lease Own Type* (default Lease); Lease Organization (dropdown); Purchase Date; On Hire Date; On Hire Location; Off Hire Date; Off Hire Location; Lease Amount; Currency (dropdown); Sticker Completed (default No); Tare Weight (KGS); Remarks. Buttons Cancel, Save.

## My Reports (page 319)
Empty for this user: the list shows no reports. One button, "Get available reports" (top right), was not pressed because it may write a user-report setting.

## Sales (Module Home, 9 tiles + Reports - Sales)

- **Call Sheet ("Call Sheet List", page CALL_SHEET; get_page_text):** Create button. Filters: Date Range, From Date, To Date (default today), Salesperson, Client (default All), Call Activity, Created User, Status (dropdown: All (default), Active, Booked, Cancelled, In Progress, Prospect, Call Planned). Format dropdown: 1. Initial Format (default), 2. Sales Call Overview. Rows, Submit. No rows at default filters; columns not confirmed.
- **Client Request List ("Client List"):** no filters, search box and Rows. Result columns (confirmed with rows, get_page_text, page CLIENT_REQUEST_LIST): Created By, Code, Name, Status, Type, Category, Port, Website, Vendor Code, Remarks. Read only (no create button seen).
- **Lead ("Sales Lead List", page LEAD_LIST; get_page_text), Create button:** filters Date Range as two dropdowns: the date type (Created, Followup (default), Updated) and the period (Today (default), This Week, This Month, Yesterday, Last Week, Last 7/14 Days, Last Month, Last Calendar Month, Last 2/3/6 Months, Last 1/2 Year(s), Last Year, Tomorrow, Next Week, Next 7/14 Days, Next Month, Next Calendar Month, Next 2/3/6 Months, Next 1 Year, Custom Range, All Records, CURRENT YEAR), From Date, To Date, Services, Salesperson Email (required, value required), Status, Client, Country, Address, Color (All, Green, Red, Yellow). Submit; view toggle between grid and chart. No rows at default filters; columns not confirmed.
- **Rate Charges ("Tariff Sheet", Create button):** list with Owner and Client filter chips; no rows at default; columns not confirmed.
- **Sales Budget ("Sales Budget List", Create button):** search and Rows; no data shown.
- **Sales Call Dashboard:** From Date (default 01-JAN-26), To Date, Salesperson, Branch, Client. One panel: "Salesperson Wise Target"; no data displayed.
- **Sales Dashboard (get_page_text):** Date Range (dropdown: ATA/ETA, ATD/ETD, Created Date (default), Job Close Date, Job Date), From Date, To Date (default today), Branch, Salesperson, Client, and an Open Job Status view with Submit.
  - Results after Submit (checked in the later pass; dialogs open over the dashboard, Close returns to it): Closed Job Report, Job Summary Report, Open Enquiry Report, and Open Leads all stayed on the loading spinner with no rows. A/R Receivables Ageing Report shows rows with columns Organization, Salesperson, Controlled Branch, 0 To 30, 31 To 60, 61 To 90, 91 To 120, 121 To 150, 151 Above, O/S Amount (values not recorded). GP Statistics (Pie-Chart) shows GP Summary and a pie-chart panel; the GP Summary table was empty in this run.
  - Note: the button positions moved after each dialog, so button titles, not click order, were used to confirm which report opened. Buttons (disabled until Submit): Closed Job Report, Job Summary Report, Open Enquiry Report, A/R Receivables Ageing Report, Open Leads, GP Statistics (Pie-Chart). Buttons were not run in this pass.
- **Shipment List - Sales (page ALL_SHIPMENT_SALES, "List of Bookings"; get_page_text):** Date Range (dropdown: Shipment Date (default), Job Date, ATD/ETD, ATA/ETA, Created Date), From, To, Created Branch, Client, Sales Person, Department, Origin, Destination, Shipment No., HBL / HAWB No., Job No., MBL / MAWB No., Shipper, Consignee, Created User, Shipment Status (dropdown: All, Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice), Type (All, Export, Import, Transhipment, Transit, Not Applicable). Submit. No rows at default; columns not confirmed.
- **Visiting Card Data Extractor (AI) tile (page VISITING_CARD_LIST, "Visiting Card List"; get_page_text):** buttons Back, Scan Visiting Card (not used; it uploads an image). List: Search, Rows, Options, Submit, "No Data Found." Report columns not shown because there are no records.

**Reports - Sales (11 tiles) — live-verified with rows 2026-12-07 (second live pass; widening the date range to `01-JAN-24` resolved most of the earlier "no rows at default" results):**

- **A/R Aging (Clientwise)** (page `AR_AGING_CUSTOMERWISE`): filters Created Branch, COA (required: DEBTORS RESTATEMENT ×2, INCOME TAX REFUND, MISC. CHARGES, SUNDRY DEBTORS), Organization, To Date, O/S Cutoff Type (OS Considering as on Today (default) / on given date), Currency, Controlling Branch, Salesperson. **Result columns (12, confirmed with rows):** Organization, Salesperson, Controlled branch, 0 to 30, 30 to 60, 60 to 90, 90 to 120, 120 to 150, 150 above, O/S Amount (INR), Credit Days, Credit Amount. Note on screen: "Report is based on the salesperson entered in the job/shipments. Not based on the organization master."
- **Call History**: filters Date Range, From Date, To Date, Sales Person, Client (required). **Blocked by a bug in the reference app itself**: the Client lookup's AJAX search throws a client-side JS error (`select2.min.js`: "Cannot read properties of undefined (reading 'length')") and never resolves, so no Client can be selected and no rows were ever reachable. Columns not confirmed — not a gap in this clone's knowledge, a dead end in the reference app's current build.
- **Clients Not Visited for 30 days**: filters Date Range, From Date, To Date, Salesperson. Genuinely empty even over `01-JAN-24`–today — zero rows, no header row rendered at all. Columns not confirmed.
- **Lost Client Report**: filters Date Range, From, To, Salesperson, Lost based on (required dropdown: Client Revenue Slippage %, Number of Days, Number of Shipments Slippage %), a numeric value field (label changes per dropdown choice, e.g. "No. of Days"). Help notes on screen explain each method's calculation precisely (Number of Days = shipments in range with no business in N days; Number of Shipments = % drop in shipment count vs. previous month; Client Revenue Slippage % = % drop in revenue vs. previous month). **Result columns (13, confirmed with 10 rows):** Name, Type, Categories, Branch, Last Shipment Date, Port Code, Country, Website, Phone, Area, Salesperson, Remarks, Group Name.
- **Profitability Report** (opens as **"Salesperson Job Profitability Report"**): filters Date Range (required: Job Date / Job Close Date), From, To, Salesperson. **Result columns (23, confirmed with 10 rows):** Link, Salesperson, Department, Name, Job No., Job Date, Shipment No., ETD, ETA, Origin, Destination, Job Status, G.Weight, Volume, P.Sale, P.Cost, P.GP, A.Sale, A.Cost, A.GP, Job Close Date, POL Country, HBL No., MBL No., Created By. (That's actually 24 listed — Link is the row-action icon, 23 data columns.)
- **Sales Call Target Customer List**: filters Salesperson (required-feeling — no rows render without one selected), Client, Origin, Destination; grouped by a "Salesperson Name" control break (Report Settings confirm the pivot exists). Salesperson is a broken select2 lookup like Call History's Client field — not re-tested for the same bug, but no rows were reachable without selecting one. Columns not confirmed.
- **Salesman Performance Report** (opens as **"Salesperson Performance"**, page `418`): filters Date Range, From, To, Salesperson. Tabs: Show All, Call List, New Client List, Shipment List, Outstanding. Over a wide date range, 3 of the 4 tabs return real rows (Call List stayed empty): **New Client List (5 cols, 10 rows):** Line No., Client Name, Created By, Created Date, Salesperson. **Shipment List (13 cols, 10 rows):** Salesperson, Department, Client, Shipment No., Shipment Date, Status, Origin, Destination, G.Weight, Chargeable Unit, Created on, Provisional Expense, Provisional Income, Provisional Gp. **Outstanding (8 cols, 10 rows):** Salesperson Name, Branch, Voucher Type, Voucher No., GL Date, Organization, O/S Local Amount, Narration.
- **Salesperson Performance Format1**: filters Date Range (required: Job Date / Shipment Date), From, To, Salesperson, Department; control break by Salesperson. **Result columns (6, confirmed with rows, pivoted by Department × Month-Year within each Salesperson group):** Department, Monthly Yearly, G.Weight, Volume, P.Sale (INR), P.GP (INR), P.GP%.
- **Salespersonwise Invoice**: filters Date Range, From, To, Salesperson, Organization. **Result columns (12, confirmed with 4 rows):** View (action), Invoice No, Invoice Date, Customer, Job No., Shipment No., Status, Change Status (action), A/C Name, Currency, FCY Amount, Salesperson, Remarks. Tile description: lets salespersons verify/reject assigned invoices (an approval workflow, not just a read report).
- **Salespersonwise Voucher Report**: filters Date Range, From, To, Created Branch, Voucher Type, Account, Status, Voucher No., Shipment No., Book, Narration, COA, Category (28-value org-category dropdown, same list as the clone's `OrgCategory` enum), Created By, Salesperson, Controlling Branch. **Result columns (33, confirmed with 5 rows):** Voucher No., A/C Name, Controlling Branch, Job No., Salesperson, Shipment No., Status, Received From /Paid To, Currency, Ex.Rate, V.Amount (INR), V.FCY Amount, FCY Dr Amount, FCY Cr Amount, Dr Amount (INR), Cr Amount (INR), Period, Type, Book, COA, Ref. No., Ref. Date, Narration, Created By, Created Date, G/L Date, Payment Mode, Cheque/Ref No, Cheque Ref Date, Updated By, Updated Date, Salesperson Branch, Date, Branch. Nearly identical to AC1's All Vouchers columns (confirmed elsewhere this session) plus Salesperson and Salesperson Branch.
- **Speed of Invoice**: filters Date Range, From, To, Salesperson. **Result columns (7, confirmed with 5 rows):** Salesperson, Invoice No, Report (row link), Invoice Date, Job Date, Different In Days, Job No.

**Net result:** 8 of 11 tiles now have fully confirmed result columns with real rows (A/R Aging, Lost Client Report, Profitability Report, Salesman Performance Report's 3 live tabs, Salesperson Performance Format1, Salespersonwise Invoice, Salespersonwise Voucher Report, Speed of Invoice). 3 remain columns-unconfirmed: Call History (blocked by a live bug in the reference app, not fixable by widening filters), Clients Not Visited for 30 days (genuinely zero rows over a 2+ year range), Sales Call Target Customer List (requires a Salesperson lookup that may share Call History's broken widget).

## Masters (Master List page, 37 tiles)

Tile list from the Master page: AWB Stock Master, Activity Master, Address Search, Airport, Attachments Search, Blocked Organization List, Category Master, City, Clause Master, Commodity, Contacts Search, Container Inventory, Container Type, Country, Currency, Custom Report Master, Designation, Division, Favorites, HS Codes, Landport, Notifications, Organization, Organization Group, Pack, Port Clause Map, Ports, Rate Basis, Region, Sales Call Activity, Seaport, Storage Slab, Tracking Users, Vessel, Voyage, WhatsApp SMS History, Zone.

- **AWB Stock Master (page "AWB Stock List"):** filters Airline, AWB No., Available Status (default All), Submit. Buttons: Create, Allocate AWBs. No rows at default.
- **Activity Master ("Activity Master List"):** search and Rows; Create button. No rows.
- **Address Search ("Address List"):** rows with columns Table Name, Name, Type, Status, Address, Phone, Fax, Email, Mobile. (Address values are not recorded.)
- **Airport ("Airport List"):** columns Name, Status, Code, IATA, ISO, EDI, Country, Region, Zone, Remarks. Create button. Rows confirmed (get_page_text, rechecked).

- **Attachments Search ("Attachment List"; rechecked by get_page_text):** filters Date Range (dropdown: Created Date (default), Date, Date of Expiry, Date of Issue, Followup Date, Received Date, Sent Date), From Date, To Date, Name, Ref No, Is Public? (dropdown: New, All), Type (All, Internal, External), Voucher Type, Voucher No, Job No., Shipment No., Enquiry No, Quote No. Submit. Info: Download ZIP (not used). No rows at default. Info panel: Download ZIP and hints (search by Voucher No., Shipment No., Job No., Enquiry No., Quotation No.; select attachments with checkboxes). Download ZIP not used.
- **Blocked Organization List (page 114; rechecked by get_page_text):** filters Organization Name, Branch, Organization Code, Salesperson; Submit. Columns (5 rows shown, 1-5): Name, Code, Status, Group, Primary Type, Categories, Branches, Salesperson, Country, Port, Phone, Website, Ref. VAT/TRN No., E-mail, PAN No., GST No., VAT No., City, Territory / Area, Language Name, Created User, Created On, Zone Code, Region Code, Contact Person, Network / Group, MSME No, TAN No, Ref ID. Status shows BLOCK. Note on screen: use the Edit button to review and delete blocked organizations. Not used.
- **Category Master ("Category List"):** inline editable grid with Save and Edit buttons (not used). Columns: Code, Name, Status, Master, Remarks. Total 37 rows (get_page_text). Edit mode is toggled by Edit/Save/Add Row/Reset controls; none used.
- **City Master ("City Master List"):** search, Rows, Create. No rows shown in this pass.

- **Clause Master ("Clause Master"):** search, Rows, Create. No rows.
- **Commodity Master ("Commodity Master List"):** search, Rows, Create. No rows shown.
- **Contacts Search ("Contacts List", page CTC_LIST; get_page_text):** columns Organization Code, Organization Name, Name, Designation, Department, Type, Status, Email, Phone, Mobile, Fax, City, Country, Remarks. Rows show 1-10. (Contact values not recorded.)
- **Container Inventory ("Container Inventory List"):** filters Lease Organization Name, Container Type, Submit. Button: Create (and a Select action). Columns (confirmed with rows): Container No., Container Status, Lease Type, Purchase Date, On Hire Date, On Hire Location, Off Hire Date, Off Hire Location, Lease Amount, Currency, Sticker Completed, Container Type, Lease Organization Name, Remarks.
- **Container Type Master ("Container Type Master"):** Create button. Columns (confirmed with rows, get_page_text): Code, Name, Status, Remarks, ISO Code, TEU, Length, Width, Height, Max Wight (label as shown on screen).
- **Country ("Country List"):** Create button. Columns (confirmed with rows): Edit icon, Code, Name, Status, Short Name, Region Code, Local Currency, Dialing Code, AWB Currency, Remarks.
- **Currency Master ("Currency Master List"):** Create button. Columns (confirmed with rows, get_page_text): Code, Name, Status, Short Name, Symbol, Decimal Places, Prefix, Suffix, Number to Basic, Remarks.
- **Custom Report Master ("Custom Report Master List"):** Report Name (required dropdown), Submit, Search, Rows, Options. No rows until a report is chosen.

- **Designation Master ("Designation List"):** Create button. Columns (3 rows): Edit icon, Code, Name, Status, Remarks.
- **Division Master ("Division Master List"):** Create button. Columns (4 rows): Edit icon, Code, Name, Status, Remarks.
- **HS Codes ("HS Codes List"):** search, Rows, Create. No rows at default.

- **Landport ("Landport List"):** Create button. Columns (8 rows): Edit icon, Code, Name, Type, Country, Region, Zone, Remarks.
- **Notifications ("Notification List", page NTF_LIST; get_page_text):** search, Rows, Options. No rows at default.
- **Organization Master ("Organization Details", page ORG_LIST; get_page_text):** filters Organization Name, Group Organization, Organization Code, Salesperson, Branch; Submit. Buttons: Create, Create Using GSTIN. Columns (5 rows shown, 1-5): Name, Code, Status, Group, Primary Type, Categories, Branches, Salesperson, Country, Port, Phone, Website, Ref. VAT/TRN No., E-mail, PAN No., State Code, GST No., VAT No., City, Territory / Area, Language Name, Created User, Created On, Zone Code, Region Code, Contact Person, Network / Group, MSME No, TAN No, Ref ID, Import Code. Contact values not recorded.
- **Organization Group List ("Organization Group List"):** Create button. Columns (10 rows): Edit icon, Code, Name, Type, Remarks.

- **Region Master ("Region List"):** search, Rows, Create. No rows at default.
- **Sales Call Activity ("Sales Activity List"):** columns (10 rows): Line No, Display Name, Status, Return Value.
- **Seaport ("Seaport List"):** columns (11 rows): Code, Name, Status, IATA, ISO, EDI, Country, Region, Zone, Type, Remarks.
- **Storage Slab Master ("Storage Slab List"):** search, Rows, Create. No rows shown.

- **Tracking Users ("Tracking Users List"):** search, Rows, Create. No rows.
- **Vessel List ("Vessel List"):** columns (3 rows): Code, Name, Status, Type, Built on Year, IMO No, Size, Draught, Vessel Nationality, Remarks, Created By, Created On, Updated By, Updated On.
- **Voyage Master List ("Voyage Master List"):** Create. "No data found."
- **WhatsApp SMS History ("Whatsapp SMS History"):** filters Date Range, From Date, To Date (default today), Shipment No., Job No., MBL No., Template, Type, Department, Client, Mobile No.; Submit. "No data found" at default.
- **Zone Master ("Zone List", page ZON_LIST):** Create button. The page shows a different table: columns Blc Id, Blc Blm Id, Blc Sale Local Amount, Req (with subtotal rows and a Report Total), plus Download (xls). No zone-master columns (zone code, name) appeared, so the Zone master headers are NOT confirmed. Flagged as a reference-app issue: the Zone tile opens a page that shows a different table.

- **Favorites ("Bookmark Manager", page UBM_LIST):** buttons Back, Report Bookmark, Add. Bookmark List has no rows (get_page_text).
- **Pack Master ("Pack Master List"):** Create. Columns (10 rows): Edit icon, Code, Name, Status, Remarks.
- **Port Clause Map ("Clause Port Map", page CLAUSE_PRT_MAP):** Create. "No data found." (get_page_text)
- **Ports ("Port Master List"):** Create. Columns (get_page_text, page 1 of more, shows 1-10): Code, Port Name, Status, Country, Region, Zone, Type, Remarks.
- **Rate Basis ("Rate Basis List"):** Create. Columns (10 rows): Edit icon, Code, Name, Status, Type, Remarks.

**Masters status:** all 37 tiles are opened and read. Create forms were not opened. The Zone Master column headers are not confirmed.

### M1. Complaints (`CML_LIST`, "List of Complaints")
**Search filters:** Category (dropdown: All, Shipment / Job, Voucher, Organization, Employee), Date (dropdown), From date and To date (date text), Status (dropdown: All, Opened, Closed, Pending, Cancelled). Button: Submit.
**Result:** no rows for 01-JAN-24 to 06-DEC-26. Result columns not confirmed. No Create button on this screen.

### M2. Data Backup Export (page 173, "Data Backup & Export")
**Fields:** Select All, and checkboxes for 21 categories in three groups. Master Data (6): COA, Employee, Organization, Organization Address, Organization Contacts, Payroll. Reports (10): Balance Sheet Summary, Customer Aging Summary, Invoice and Credit Note, Job List, Profit and Loss Summary, Purchase Invoice and Credit Note, Quotation List, Shipment List, Supplier Aging Summary, Trial Balance List. Transactions (5): AP Outstanding, AR Outstanding, GL Journal, VAT IN, VAT OUT. Button: Request Backup.
**Status cards:** Backup Service Active, 21 backup categories, 0 ready to download, daily limit 0 of 1 requests used.
**History grid:** "No backup requests yet". Result columns not confirmed.
**Rules shown on the page:** one request per day, files ready by 5:00 AM the next day, links valid for 48 hours.
**Not run:** Request Backup, because it creates a backup request.

### M3. User Access (page 1432, "List of Users")
**Search filters:** Status filter (text: "Status not in 'BLOCK'" with Edit Filter and Remove Filter). Button: New User Request, which creates a request, so it was not used.
**Result columns (confirmed with rows, 11):** Name, Display Name, Status, Company, Type, Login, Email, Voucher Rights, Change Base Company, Activity, Remarks.
**Note:** the page shows the Fresa subscription key. It is not recorded in these notes.

### M4. User wise performance (page 1442)
**Search filters:** From Date and To Date (date text). Buttons: Submit, Monthly Attachment Storage (not run).
**Result columns (confirmed with rows, 8):** User Name, Organizations, Enquiries, Quotes, Shipments, Jobs, Vouchers, Call Sheet.

### M6. Management Dashboard Reports (page 1447, "Management Dashboard - Reports")
**Filters:** Date Range (From and To date text), Branch, Client, Sales Person, Department (lookups, default All). Button: Submit.
**Default view ("Open Job status report", confirmed with rows, 36 columns):** Branch, Department, Sales Person, Enquiry No, Shipment No, Shipment Date, Job No, Job Date, Client, POL, POD, Remarks, BL /AWB No., Airlines/Voyage No., Vehicle Number, Voyage / Airline Booking Number, Shipping Line, ETA, ATA, Shipper, Consignee, Delivery Agent, KPI Name, KPI Last Update, Container No./Type, No of pieces, Chargeable Unit, Invoice Status, Client O/S > 30 days (INR), Client O/S > 60 days (INR), Client O/S (INR), GP Amount (P.GP) (INR), P GP %, Operations Remarks, DO Date, Proof Of Delivery.
**Buttons (each opens a modal dialog, after Submit):**
- **Open Leads:** dialog with search and Options; no rows returned (spinner did not resolve). Columns not confirmed.
- **Pending Claims (rows):** columns Client Name, Job Number, Job Created Date, Department, BOE No, Claim Date, Shipment No., Shipment Date.
- **Daily Job Summary (rows, 1):** columns Previous Opened Jobs, Today Opened Jobs, Today Closed Jobs; a Download link (not used).
- **GP Statistics (Pie-Chart):** table GP Summary with columns Department, P GP (INR), and Total GP; a pie-chart panel (Total GP shown as a negative number in the sample). Pie chart is a visual.
- **Open Enquiry Report:** dialog with no rows returned (spinner did not resolve). Columns not confirmed.
- **Invoice Status Report:** dialog with no rows returned (spinner did not resolve). Columns not confirmed.
- **Accounts Receivable Report (rows):** columns Organization, Salesperson Name, O/S Amount, Credit Days, Credit Amount, 0 To 30, 31 To 60, 61 To 90, 91 To 120, 121 To 150, 151 Above.
- **Accounts Payable Report (rows):** columns Organization, O/S Amount, Credit Days, Credit Amount, 0 To 30, 31 To 60, 61 To 90, 91 To 120, 121 To 150, 151 Above.
- **Open Job Status (rows):** columns Branch, Enquiry No., Client Name, Department, Sales Person, POL, POD, Remarks, Job No, Job Date, BL/AWB No, No Of Pieces, Chargeable Unit, Airlines/Voyage Name, Airlines/Voyage No., and more to the right (not fully read).
- **Job Summary Report (rows):** columns Job No., Job Date, Job Status, Job Close Date, Subjob No., Shipment No., Shipment Date, Shipment Status, Branch, Department, Division, Client, Quote No., HBL/HAWB No., HBL/HAWB Date, BL Status, MBL/MAWB No., and more to the right (not fully read).

**Note on clicks:** the button row moves after Submit. Positions were re-checked from a screenshot each time, and the titles of each dialog were confirmed.

### M8. All Jobs-MIS (page ALL_JOBS, "All Jobs")
**Filters:** Date Range (dropdown, default Job Date), Branch, Department, Job No., Shipment No., Created User (multi-select), From Date, To Date (default today), Client, Origin, Destination, Sales Person, MBL / MAWB No., HBL / HAWB No., Job Status (dropdown), Operational Status (dropdown), Container No. Buttons: Create, Upload Manifest, Submit, Job Summary.
**Result columns (confirmed with rows, 60+ columns, full list):** Link (edit), Job No., Branch, Department, Report, Job Date, Shipment No., Job Status, No of Subjob, MBL No., BL No., Client, Sales Person, Vessel/Flight Name, Vessel/Flight No., POR, POL, POD, POF, ETD, ETA, Total Pcs, Total Volume, Gross Weight, Remarks, Created User, Created On, Customer service, Freight Terms, Carrier Booking No., Carrier Booking Date, Documentation Cutoff Date, AES Filing Date, First Receiving Date, Port Cutoff Date, Document Ref No, Quote No, INCO, Operational Status, Routed, Routed By, Carrier Agent, Declaration No, No.of.TEU, Shipment List, Internal Remarks, Invoice No., Pricing Coordinator, Operation, Enquiry No, Consignee, Shipper, Delivery Agent, Client Status, Job Close Remark, POL Country.
**Operational Status values (dropdown, 60+ values):** Opened, Validated, Activity Completed, Closed, Re-Opened, Exit, MOFAIC, Customs, On Rail, Discharged, Out For Delivery, Delivered, Pick up, VAT Inspection, Refund Of Deposit, NON Remittance Claim, On Hand, Booking Created, Booking Confirmed, Shipment Gate out, Cargo Loaded, Customs Under Process, Customs Completed, Shipment Gate In, Shipment Load Listed, Shipment Onboard, VSL/FLGHT Departed, VSL/FLGHT Arrived, Initiated, Do Requested, Do Received, Declaration Under-process, Under Inspection, Custom Cleared, Delivery Scheduled, Delivered, Mofaic Pending, Job Completed, Escalated to A/c, Docs Pending, Shipment Picked Up, Shipment in Transit, On Duty Payment, Bayan Booked, Not Discharged, On Inspection, On Sealback, Waiting For Discharge, Vessel Sailed, On Demurrage.
**Date Range options:** Job Date, ATD/ETD, ATA/ETA, Created Date, B/L Date, Shipment Date.
**Buttons:** Job Summary (opens a summary view, not run in this pass).
**Note:** Create and Upload Manifest were not used.

### M7. Reports - MIS (Module Home, 11 tiles)
Tile list from the Reports - MIS page: All Shipment Summary based on GL date, Client Department Wise Profitability, Client Wise Profitability, Consolidated Profitability, Departmentwise Monthwise Summary, KPI Report, Salesman Profitability (opens "Salesperson Profitability Report"), Salesperson Performance with Departmentwise, Top-N Report, TradeLane Profitability, Weekly and Monthly Reports.

- **Client Wise Profitability (page CUSTOMER_PROFITABILITY):** filters Date Range, From Date, To Date, Client. Result columns (confirmed with rows): Client, P Sale, P Cost, P GP, P GP%, A Sale, A Cost, A GP, A GP%.
- **Consolidated Profitability (page with tabs):** filters Date Range, From, To, Branch, Division, Department, Client, Salesperson, Submit. Tabs: Show All, Consolidated Profitability, Job Vouchers Breakup, Job Vouchers All, Pending Vouchers, Pending Provisions. Filters also include Division (dropdown: CLEARANCE DIVISION, FREIGHT FORWARDING DIVISION, TRANSPORT DIVISION, WAREHOUSE DIVISION). Submit. (get_page_text, corrected.) The Show All view has three voucher sections, each with its own Search and Rows: (1) Job Vouchers Breakup, columns COA, COA Type, Department, Job No., Shipment No., Job Date, Voucher No., GL Date, Narration, Status, Client, Salesperson, Dr Amount, Cr Amount, Ledger Amount (INR) (3 rows confirmed); (2) Job Vouchers All, columns COA, COA Type, COA Group, COA Subgroup, Job No., Job Date, Job Month, Voucher No., GL Date, GL Month, Dr Amount, Cr Amount, Net Amount, Narration (3 rows confirmed); (3) Pending Vouchers and Pending Provisions, both no data. The Consolidated Profitability tab's own grid was not read separately.
- **Departmentwise Monthwise Summary (page 1431):** filters Date Range (dropdown: Job Date (default), ETD, ETA), From Date, To Date, Branch, Job No, Department; Submit. Pivot (get_page_text): row Department and Type of Value (1. SHIPMENTS, 2. REVENUE, 3. GP, 4. GP%), with value columns by month (example: 2026-12) and TOTAL MONTH. Pivot controls: Report Settings, Edit Pivot, Remove Pivot. Confirmed with rows.
- **KPI Report (page KPI_REPORT):** required From Date and To Date; optional Flight No., MAWB No., HAWB No., Job No., Shipment No. Submitted 01-JAN-24 to 06-DEC-26 and 01-DEC-26 to 06-DEC-26: no rows in either run (get_page_text shows "KPI Report List" with an empty grid). Columns not confirmed; the reference data has no KPI records in these ranges. Note: To Date is blank when the page loads and must be filled before Submit.
- **Salesperson Profitability Report (page 1405):** filters Date Range, From, To, Created Branch, Salesperson. Result columns (confirmed with rows, plus a total row): Branch, Salesperson, P Sale, P Cost, P GP, P GP%, A Sale, A Cost, A GP, A GP%.
- **Salesperson Performance with Departmentwise (page SALESPERSON_DEPT_PERFORMANCE):** filters Date Range, From, To, Created Branch, Salesperson, Department. Result columns (confirmed with rows): Salesperson, Department, Branch, No of Pcs, No of Container, Volume, G.Weight, A Sale, A Cost, A GP (right-hand columns not fully read).
- **TradeLane Profitability (page TRADELANE_PROFITABILITY; get_page_text):** filters Date Range, From, To, POR (All), POF (All), Submit. (Corrected: the second port filter is POF, not POD.) Result columns (confirmed with rows, plus a total row): POR, POD, P Sale, P Cost, P GP, P GP%, A Sale, A Cost, A GP, A GP%.
- **Top-N Report (page Top N):** filters Date Range, From, To, Top N (dropdown, default Client), Department, Job, Display Record (default 10); Submit (get_page_text, page 1407). Submitted with 01-JAN-24 to 06-DEC-26 and Top N = Client: result columns (confirmed with rows, 10 rows): Client, P Sale, P Cost, P GP, P GP%, A Sale, A Cost, A GP, A GP%.
- **Weekly and Monthly Reports (page 1409):** filters Branch, Type (dropdown), From Date (default 28-NOV-26), To Date (default 06-DEC-26), Submit. Tabs: Show All, Job Details, Shipment Details, Salesperson Call Sheet, Accounts Receivables, Accounts Payables, Bank / Cash Balance. Accounts Receivables and Accounts Payables carry a note that O/S is as of today. Submitted with the default dates: the Shipment Details grid (confirmed with rows) has columns Branch, Department, No of Shipments, P Income, P Expense, Provisional GP, A Income, A Expense, Actual GP, G.Weight, V.Weight, Volume, No of TEU, No of Container, with a total row. Other tabs, checked in the later pass (default dates, Branch and Type unset):
- Job Details: heading only; no rows.
- Salesperson Call Sheet: heading only; no rows.
- Accounts Receivables: columns Organization, Salesperson, 0 to 30, 30 to 60, 60 to 90, 90 to 120, 120 to 150, Above 150, O/S Amount; paged (1-15 of 221 shown).
- Accounts Payables: columns Organization, 0 to 30, 30 to 60, 60 to 90, 90 to 120, 120 to 150, Above 150, O/S Amount; paged (1-15 of 91 shown). The AP grid has no Salesperson column.
- Bank / Cash Balance: columns Code, Name, Balance; 6 rows plus a Report Total.
(Organization and balance values are not recorded here.)
- **All Shipment Summary based on GL date:** see the entry under M7 above, now confirmed with rows and full column list.
- **Client Department Wise Profitability:** see the earlier entry, with 10 columns confirmed.

### M7a. Earlier sub-report notes (kept)
- **All Shipment summary based on G/L date (page 667, "List of Bookings"):** filters Date Range (dropdown, unset), From Date, To Date, Created Branch, Client, Sales Person, Department, Origin, Destination, Shipment No., HBL / HAWB No., Job No., MBL / MAWB No., Shipper, Consignee, Created User, Shipment Status (All, Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice), Type (All, Export, Import, Transhipment, Transit, Not Applicable); Submit.
  - The earlier 01-JAN-24 to 06-DEC-26 run timed out. A run with From Date 01-DEC-26 returned rows (10 per page).
  - Result columns (get_page_text, all shown): Job No, Job Local Ref, Mode, Service Type, Job Date, Branch, Department, Status, Client, Hbl No/date, No.of.subjobs, Mawb/mbl No, Carrier Name, Shipment Service Type, Mode Of Transportation, Destination, Dest. ETA, Discharge, Disch. ATA, Job Closed Date, Salesperson, Agent, Load, Load ATD, Origin, Consignee, Consignor/shipper Code, Shipper, Weight, Weight Unit, Volume, Volume Unit, Chargeable Value, Chargeable Unit, Twenty & Forty Foot Fcl Container Teu, Twenty Foot Equivalent Unit, Forty Foot Equivalent Unit, A.sale, P.sale, Total Income, A.cost, P.cost, Total Expense, Profit, Profit / Rev Margin %, Profit /cost Margin %, Shipment No.
- **Client Department Wise Profitability (page 1404, "Client Department Wise Profitability Report"):** filters Date Range (From and To), Client (lookup), Department (lookup), Submit. Result columns (confirmed with rows, 10 per page): Client, Department, P Sale, P Cost, P GP, P GP%, A Sale, A Cost, A GP, A GP%. Meaning of the P and A prefixes not confirmed in the app; in the sample rows the two sets of values are identical.

### M5. Management Dashboard (page 1424)
**Filters:** From Date and To Date (date text), Department (dropdown), Branch (dropdown).
**Charts (not tables):** No of Shipments by department and month; No of Jobs by department and month; No of Enquiries; No of Quotes; Enquiry vs Quote vs Booking vs Job; Monthwise P.GP; Top 10 Customers Based on GP (no data); Top 10 Customers Based on Volume (no data); Job Month vs TEUs. Filter tabs: Sales, Accounts, Top 10, Department.

### All Shipments: full result columns (confirmed with rows, search 01-JAN-24 to 06-DEC-26)
Client, Branch, Shipment No., Report, Department, Shipment Date, Shipment Status, Job No., Invoice No, Subjob No., Sales Person, Controlling Branch, B/L / HAWB No., B/L / HAWB Date, Origin, ETD, ETA, Destination, Freight Terms, No. of pcs, Volume, Gross Weight, P.Sale, P.Cost, P.GP, No. of Submaster, Shipper, Consignee, Barcode Scanned Value, Barcode Scanned Date, Type, Created On, Customer Service, HAZ, HAZ Type, Carrier Booking No., Carrier Booking Date, Documentation Cutoff Date, AES Filing Date, First Receiving Date, Port Cutoff Date, Comments, Delivery Agent, Document Agent, Carrier Name, Ship Name, Doc Ref No., Inco, Invoice No., Origin Agent, DO Date, DO Valid Upto, MBL / MAWB No., Job Close Date, Lot No., RORO Brand, RORO Chasis No., RORO Model, Routed, Routed By, Free Time Cargo, Delivered Date, Handling Person, Transporter, DO No., Service Type, Co-Loader, Terminal, Local Customer, Chargeable Unit, No. of TEU, No of 20FT, No of 40FT, Marks & No., Place of Delivery, Is FOC, Client Status, POL Country.
(That is 78 result columns. "Invoice No" and "Invoice No." appear as separate columns. Each row also has a Report icon and an edit icon.)

### 2. Enquiry Sheet (`ENQUIRY_SHEET`, "All Enquiry" / "Enquiry List")
**Search filters**
| Label | Type |
|---|---|
| Date Range | dropdown: Confirmed Date, Created Date, Enquiry Date (default), Job Date, Shipment Date |
| From Date / To Date | date (DD-MON-RR) |
| Branch | lookup list (default All) |
| Client | lookup list (default All) |
| Sales Person | lookup list (default All) |
| Department | lookup list (default All) |
| Origin / Destination | lookup list (default All) |
| Enquiry No | text |
| Created User | lookup list |
| Enquiry Status | dropdown: All (default), Approved, Booking not created, Budgetary, Confirmed, Job not created, Pending, Quote not created |

**Result columns (40, confirmed with rows, search 01-JAN-24 to 06-DEC-26):** Client, Branch, Enquiry No., Enquiry Date, Status, Quote No. / Status, Shipment No., Job No., Country, Department, Sales Person, Sales Coordinator, Pricing Coordinator, Origin, Destination, Place of Delivery, Shipper Name, Consignee Name, Carrier Agent, Commodity, Network Name, Weight, Volume, No. of TEU, Gross Profit, Internal Notes, Created On, Created By, Updated On, eBooking User, INCO Term, No. of Pcs, POF Country, POL Country.

**Buttons:** Back, Create, Search, Submit, Options, Maximize. Summary tabs: Salesperson Wise Summary, Department Wise Summary.

**Create Enquiry form (confirmed fully, 08-Dec-2026 via Playwright + user screenshots, walked AIR EXPORT through to Summary without clicking Finish):** a 5-step wizard, **not** a flat form — this supersedes the old flat field list assumed from the detail/edit page below. Progress rail: **Create Enquiry → Port Details → Planned Container / Consignment → Charge Details → Summary**.

- **Step 1 — Create Enquiry** (`f?p=127:2415`): "What type of Enquiry would you like to create?" — 7 department tiles (AIR EXPORT, AIR IMPORT, LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTAINER LOAD, SEA IMPORT FULL CONTAINER LOAD, TRANSPORTATION), each a link to step 2 with `P2416_CATEGORY_DPT` set to that department's id. Department is chosen **before** any other field, not as a dropdown inside a form.
- **Step 2 — Port Details** (`f?p=127:2416`): Branch (dropdown, defaults to user's branch), Department (locked from step 1), Enquiry Date (defaults today); **Client*** (org popup-select, has an inline "create new organization" modal link), Shipper (dropdown), Consignee (dropdown); Address (dropdown, populates from Client), **Origin*** (port popup-select — DB field `POR`), **Destination*** (port popup-select — DB field `POF`, despite the on-screen label pairing suggesting POL/POD); INCO Terms (18 options), Service Type (26 options, e.g. FCL/LCL/BREAKBULK/COASTAL/AIR/SEA/...); Place Of Receipt, Place Of Delivery (free text, separate from the Origin/Destination popups above); ETD, ETA (date pickers); PP/CC (Prepaid/Collect), Payable at, Dispatch at (free text, were pre-filled "CHENNAI" in the one run observed — likely branch-default); Internal Remarks. Buttons: Previous, Cancel, Next.
- **Step 3 — Planned Container / Consignment** (department-specific fields; AIR EXPORT shape confirmed): Client/Department shown read-only; Employee/Agent radio (Agent vs Employee); **Salesperson*** (dropdown); Sales Coordinator, Price Coordinator (dropdowns); Airline (dropdown), Flight No, Flight Name (text); No. of Pcs, Gross Weight (+ Unit, default KGS), Volume Weight (+ Unit, default CBM), Volume, Chargeable Unit, No. of Containers (text); Container Type (dropdown); Network Name (dropdown); HS Code, Commodity Description, Remarks (text/textarea). (Sea FCL likely swaps Airline/Flight for Vessel/Voyage/Container-no fields — not yet confirmed, same department-conditional pattern as elsewhere in the app.)
- **Step 4 — Charge Details**: Client/Department shown read-only; Amount (text) + a "Charges" grid region (add-charge-line UI, not expanded in the run observed).
- **Step 5 — Summary**: read-only review split into 3 panels — **Enquiry Info** (Origin, Destination, Enquiry Date, INCO Terms, ETD/ETA), **Container Details** (Airline, Flight/No., No. of Pcs, Volume, Volume Weight, Gross Weight, HS Code, Description, Remarks), **Charges** (list, empty if none added) — plus header Client/Branch/Department/Shipper/Consignee. Buttons: Previous, Cancel, **Finish** (green — not clicked, would create the real row).

**Known live-app bug hit during this exploration:** opening the Client or port popup-selects via Playwright intermittently threw a `select2.min.js` `TypeError: Cannot read properties of undefined (reading 'length')` and triggered a false "Your session has ended" dialog, logging the automated session out. The same fields worked fine when the user filled them by hand in the same browser window — looks like a timing/race issue specific to programmatic fast-fill, not a bug worth reproducing in the clone.

**Implication for the clone:** `/customer-service/enquiries/new` (`src/app/(app)/customer-service/enquiries/new/page.tsx`) is currently a single flat form and does not match this 5-step wizard shape. Not yet rebuilt — flagging as a confirmed gap, pending a decision on whether to rebuild the create flow as a multi-step wizard.

### 3. Pricing Dashboard (`PRICING_DASHBOARD`)
**Search filters:** Date Range (From / To date, text, DD-MON-RR), Branch (lookup), Client (lookup), Sales Person (lookup), Department (lookup), Origin (lookup), Destination (lookup), Enquiry No (text), Created User (lookup), Enquiry Status (dropdown: All, Created, Draft, Verified, Pending, Approved, Confirmed, Sent for review, Quoted, Follow-up 1, Follow-up 2, Follow-up 3, Cancelled, Lost, Budgetary, Floated, No response). Button: Submit.

**Tabs:** Open Enquiry Report (table) and Quotation status-wise statistics (pie chart, not read in detail).

**Open Enquiry Report columns (22, confirmed with rows):** Client, Branch Name, Enquiry No, Date, Quote Status, User Name, Sales Person, Department, Quote No, Shipment No, Job No, Origin, Destination, Remarks, Created Date, Created On, Quote given time, Job Date, Created By, Volume, Weight, No Of Containers.

**Note:** The enquiry status list here (17 values) is wider than the Enquiry Sheet's list (7 values). Both are separate screens.

### 4. Sailing Schedule (`SSD_LIST`, "Sailing Schedule List")
**Search filters:** Date Range (dropdown), ETD From Date and ETD To Date (date text), Carrier (lookup), Vessel Name (dropdown), Sailing No. (text), POL (lookup), POD (lookup). Button: Submit. A search over 01-JAN-24 to 31-DEC-27 returned no rows, so the result columns are not confirmed.

**Buttons:** Back, Report, Sailing Schedule Upload, Create, Submit, Options.

**Create / edit dialog ("Sailing Schedule Edit"), read without saving:** tabs Show All, Vessel Info, Origin / Destination.
- Vessel Info: Vessel Name (dropdown, with a + button to add a vessel), Voyage No (text), Carrier (dropdown), Carrier Ref No (text), Transit Time (text, default "Ex 6 (in Days)"), Category Type (checkboxes: FCL, LCL, COLOAD), Status (dropdown, required, default Active), Remarks (text), Is Publish Web? (checkbox).
- Origin: POL (dropdown), POL ETA (date), POL ETD (date), Cutoff (date).
- Destination: POD (dropdown), POD ETA (date).
- Buttons: Close, Help, Save. Closed with Close; nothing saved.

### 5. Shipment - Agent EDI (page 672, "Agent EDI Shipment List")
**Search filters:** Date Range (dropdown: ATA/ETA, ATD/ETD, Created Date, Job Date, Shipment Date), From Date and To Date (date text), Created Branch, Client, Sales Person, Department, Origin, Destination (lookups), Shipment No., HBL / HAWB No., Job No., MBL / MAWB No. (text), Shipment Status (dropdown: All, Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice). Button: Submit.

**Result columns (37, confirmed with rows):** Shipment No, Shipment Date, Department, Shipment Status, Job No, Subjob No, Job Date, Job Status, BL No, BL Date, Branch, Vessel, Voyage No, Sales Person, Origin, POL, ETD, POD, ETA, Destination, Bkg No. of Pcs, Bkg Volume, Bkg Gross Weight, No. of Pcs, Gross Weight, Volume, Client, Shipper Name, Consignee Name, Type, Customer Service, PP/CC, Is Hazardous, Hazardous Type, Carrier Name, Client Type, Created On. (The first column is a row-selection checkbox labelled "Agent EDI".)

**Action:** the menu text says the page generates an Agent EDI XML file and lets you download it. I did not select rows or run the download, so the generation step is not confirmed.

### 6. Shipment Costing Search (page 651, "Shipment Costing Search")
**Search filters:** Date Range (dropdown: Shipment Date, Job Date, ATD/ETD, ATA/ETA, Created Date), From Date and To Date (date text), Created Branch, Client, Sales Person, Department, Origin, Destination (lookups), Shipment No. (text), Shipper and Consignee (lookups), Created User (lookup), Status (dropdown: All, Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice), Type (dropdown: All, Export, Import, Transhipment, Transit, Not Applicable). Buttons: Submit, Go, Actions, Reset.

**Result columns (34 in the grid header, shown even with no rows):** Origin, Client, Destination, Shipment No., Shipment Date, Branch, Shipment Status, Department, Job No., Subjob No., Job Date, Job Status, Voucher No, BL No., BL Date, Vessel, Voyage No., Sales Person, POL, POD, ETD, ETA, No. of Pcs, Gross Weight, Volume, P.Sale, P.Cost, P.GP, Created On, PP/CC, Hazardous, Hazardous Type, Created User, Remarks.

**Costing panel:** "Selected Shipment No." with the formula text "Sale = Qty x Amount per Unit x Ex.Rate; Cost = Qty x Amount per Unit x Ex.Rate". Opens for the shipment selected in the grid. The panel's own fields were not opened.

### 7. Shipment Tracking (page 666, "Shipment Tracking")
**Search filters:** Date Range (dropdown: Shipment Date, Job Date, ATD/ETD, ATA/ETA, Created Date), From Date and To Date (date text), Created Branch, Client, Sales Person, Department, Origin, Destination (lookups), Shipment No., HBL / HAWB No., Job No., MBL / MAWB No. (text), Shipper and Consignee (lookups), Created User (lookup), Status (dropdown, 15 values as in Shipment Costing Search), Type (dropdown: All, Export, Import, Transhipment, Transit, Not Applicable). Button: Submit.

**Result columns (40, confirmed with rows):** Client, Branch, Shipment No., Department, Shipment Date, Status, Job No., Subjob No., Sales Person, Controlling Branch, B/L / HAWB No., B/L / HAWB Date, Origin, ETD, ETA, Destination, Freight Terms, No. of pcs, Volume, Gross Weight, No. of Submaster, Shipper, Consignee, Barcode Scanned Value, Barcode Scanned Date, Type, Created On, Customer Service, HAZ, HAZ Type, Carrier Booking No., Carrier Booking Date, Documentation Cutoff Date, AES Filing Date, First Receiving Date, Port Cutoff Date, Comments, Delivery Agent, Document Agent, Carrier Name.

**Note:** this grid is a subset of All Shipments (78 columns). It leaves out the P.Sale, P.Cost, and P.GP columns and most of the B/L and invoice detail.

**Note on navigation:** moving to this screen from the previous one raised a "Leave site?" prompt. Nothing had been entered there, so it was discarded.

### 8. Warehouse Dock Schedule Report (page 693, "Dock Schedule Report")
**Search filters:** Date Range (dropdown, empty by default), From Date and To Date (date text, default today), Client (lookup, default All), Vehicle No (text), Container No. (text). Buttons: Submit, Search, Options. Rows selector (default 10). The report returned no data for the default range. Columns are not confirmed.

**Create "Dock Schedule" dialog, read without saving:**
| Field | Type | Notes |
|---|---|---|
| Branch | lookup | required; default MUMBAI |
| Date | date | required |
| Schedule Time | time | |
| Status | dropdown | default Active |
| Vehicle No | text | |
| Truck Type | dropdown | default -Select- |
| Container No | text | |
| Ref.No | text | |
| Client | lookup | |
| Allocated Dock | text | |
| Loading / Unloading Type | dropdown | default -Select- |
| Security Status | label only | control not visible in the screenshot |
| Remarks | label only | control not visible in the screenshot |

Buttons: Cancel, Save. Cancelled, nothing saved.

**Session note:** the page needs the link's `cs` token. Opening it with a fresh URL raised "Session state protection violation". The link with the token works.

### 9. HBL/HAWB Draft to Shipment - AI (page 2710, "HBL Upload List")
**Search filters:** Date Range (dropdown, required), From Date and To Date (date text, required). Button: Submit. The list shows "No data found".

**HBL Upload wizard, read without uploading (2 steps: "HBL Upload File", "Extracted HBL Details"):**
- Step 1: Extract Type (dropdown, required), Upload (file chooser, required). Buttons: Cancel, Previous, Next.
- Step 2 ("Extracted HBL Details") was not opened, because it needs a file.

**Action:** the menu text says the uploaded HBL/HAWB is read by AI and turned into a shipment record. The upload was not run, so this is not confirmed.

## Customer Service: Reports - CS (16 sub-reports)

### R1. Agent Followup (`AGENT_FOLLOWUP`, "Agent Followup List")
**Search filters:** Date Range (dropdown, empty by default), From Date and To Date (date text), Origin Agent (lookup, default -Select-), Shipment No (text). Button: Submit.
**Result:** no rows over 01-JAN-24 to 06-DEC-26. **Gap check:** with Origin Agent = GLOBAL VISION SHIPPING AGENCIES INDIA PVT LTD and Date Range = All Records, still no rows. This reference company has no agent follow-up records, so the result columns are not confirmed.

### R2. Buyer Consolidation Report (`BOOKING_LIST`, "Buyer Consolidation Report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Department (lookup), Client (lookup), Sales Person (lookup), Status (dropdown, default All), Shipment No (text). Button: Submit.
**Result columns (25, confirmed with rows):** Shipment No, Shipment Date, Status, BL No, MBL No, Client, Origin, Shipper, Buyer / Consignee, Reference No, Flight Name, Voyage No, Cross Trade, ETD, ETA, POR, POD, POF, Pcs, Volume, Weight, P.Income, P.Expense, P.GP, Sales person.
**Note:** the profit columns here are named P.Income and P.Expense. All Shipments names them P.Sale and P.Cost.

### R3. Client Followup (`CLIENT_FOLLOWUP`, "Client Followup List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Client (lookup, default -Select-), Shipment No (text). Button: Submit.
**Result:** no rows over the wide range. **Gap check:** with Client = SUNROCK (IMPEX) and Date Range = All Records, still no rows. This reference company has no client follow-up records, so the result columns are not confirmed. The filters are the only verifiable part.

### R4. Clientwise GP (`CLIENTWISE_GP`, "Client Wise GP")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Client (lookup, default -Select-). Button: Submit.
**Result columns (8, confirmed with rows):** View (row-link icon), Client, Status, P Sale, P Cost, P GP, A Sale, A Cost, A GP.
**Note:** P = provisional, A = actual. Columns are named "P Sale / P Cost / P GP" here, with no dot.

### R5. Clientwise GP With Job Details (`CS_CLIENTWISE_GP_WITH_JOB`)
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Client (lookup, default -Select-), Job No (text). Button: Submit.
**Result columns (12, confirmed with rows):** Job No, Date, Client, Shipment No., Subjob No., Status, P Sale, P Cost, P GP, A Sale, A Cost, A GP.

### R6. Consol Report (`CONSOLE_REPORT`, "Consol Report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Agent (lookup, default All), Job No. (text), Shipment No. (text). Button: Submit.
**Result columns (16, confirmed with rows):** Job No., Shipment No., BL No., Department, Agent, ETD, ETA, Vessel / Flight Name, Voyage / Flight No., No of Pcs, Volume, G.Weight, No of Teus, No of Containers, Origin, Destination, Freight Terms.

### R7. DSR Report (`DSR_REPORT`, "DSR Report")
**Search filters:** Date Range (dropdown: Job Date, ATD/ETD, ATA/ETA, Created Date, B/L Date, Shipment Date), From Date and To Date (date text), Branch (lookup, default All), Client (lookup, **required**), Sales Person (lookup), Department (lookup), Origin and Destination (lookups), Job No., MBL / MAWB No., Shipment No., HBL / HAWB No., Container No., Created User (text or lookup), Job Status (dropdown, multi: Created, Opened, Validated, Activity Completed, Prorated, Closed, Cancelled, Re-Opened, Ready to Invoice, Exit, MOFAIC, Customs). A report-format dropdown offers: "1. Initial Format" (default), "1. International Panels Shipment Report", "2. SPIRIT DSR". Buttons: Submit, Report.
**Result:** "Please select client" error without a Client. **Gap filled:** with Client = SUNROCK (IMPEX) and 01-JAN-24 to 06-DEC-26, the report returned rows. Result columns (39): Job No., Job Date, Job Status, Subjob No., Shipment No., Shipment Date, Shipment Status, Organization, Department, Division, HBL/HAWB No. (two HBL/HAWB columns), MBL/MAWB No., MBL/MAWB Date, Ref No., Shipper, Consignee, Origin Agent, Delivery Agent, Carrier Agent, Notify1, Notify2, Employee, Vessel / Flight Name, Vessel / Flight No., ETD, ETA, POR Name, POL Name, POD Name, POF Name, BKG PCS, BKG G.Weight, BKG Volume, No.of Pcs, G.Weight, Volume, Cross Trade, Created By.

### R8. Job List - CS (`JOB_LIST`, "Job List Report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Department (lookup), Client (lookup), Sales Person (lookup), Status (dropdown), Job No (text), Shipment No (text). Button: Submit.
**Result columns (46, confirmed with rows):** Job No, Job Date, Job Status, Subjob No, Division, Department, Shipment No, Shipment Date, Client, Shipper, Consignee, Origin Agent, BL/HAWB No, BL/HAWB Date, MBL/MAWB No, MBL/MAWB Date, Reference No, Delivery Agent, Carrier Agent, Notify1, Notify2, Sales Person, Vessel/Flight Name, Voyage/Flight No, POR Name, POL Name, POL ETD, POD Name, POD ETA, POF Name, Cross Trade, Bkg.PCS, Bkg.Volume, Bkg.Gweight, PCS, Volume, Weight, P.Sale (INR), P.Cost (INR), P.GP (INR), Created By, Container No., Carrier Name, Commodity Description, Routed, Routed By.
**Note:** the same screen is also the "Job List" menu item in Documentation and the "Work In Progress" card. Its profit columns are labelled (INR).

### R9. KPI Report for Shipment and Job (`KPI_REPORTFORMAT`)
**Search filters:** Date Range (dropdown: Shipment Date, Job Date, ATD/ETD, ATA/ETA, Created Date), From Date and To Date (date text), Created Branch (lookup, default All), Client (lookup, default All), **Department (required)**: AIR EXPORT, AIR IMPORT, LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTAINER LOAD, SEA IMPORT FULL CONTAINER LOAD, TRANSPORTATION. Also Shipment No., HBL / HAWB No., Job No. (text), and a KPI status filter. Buttons: Submit, Search, Options.
**Result columns (33, confirmed with rows, department SEA EXPORT FULL CONTAINER LOAD):**
- Base (8): Branch, Department, Client, Shipment No, Shipment Date, B/L No, Job No, Job Date.
- KPI milestone columns (25): Send Routing To Agent; Loading/Stuffing Status to be followed with agent; Drafts Received From Agent; Draft Sent to Consignee for Approval; Draft Approval Received from Consignee; Draft Confirmed to Agent; Check Vessel ATD/SOB; 1st Update to Consignee; Pre_Alert Documents Received with Invoice; Check Arrival Status with Local Carrier; 2nd Update to sent to Consignee along with OBL or telex BL; Check CFS Nomination If required; Check IGM to be filed Via; File IGM; Check HBL & MBL Telex Status with Agent; Check Arrival Status; Confirm ATA; 3rd Update to Consignee with IGM Details; Get Carrier Invoice for Local Charges; Generate Invoice; Issue DO/Endorsement; Update Agent for Release of Shipment; Close File; Other Remarks; Remarks.
**Note:** each KPI column is a checkpoint. A completed step shows a value in its cell.

### R10. KPI Status with Shipment and Job details (`SHIPMENT_JOB_KPI_LIST_STATUS`, "Shipment or Job KPI List with Status")
**Search filters:** Date Range (dropdown: Completed KPI Date, Expected KPI Date, Job Date, Shipment Date, plus DTD choices), From Date and To Date (date text), Created Branch (lookup), Department (dropdown), Client (lookup), Shipment No., HBL / HAWB No., Job No. (text), KPI List (dropdown of the 25 KPI milestones in R9), Expected Status (dropdown: All, Dates Blank, Dates Selected), KPI Completed (dropdown: All, Completed, Pending), Remarks (text), Created User (lookup). Buttons: Submit, Search, Booking List, Options.
**Result:** no rows for a wide range with default filters. Columns not confirmed. The KPI List and Department filters were not set, so they may be needed.

### R11. Job and Shipment with KPI Details, Format 1 (`JOB_SHIPMENT_KPI_DETAILS`)
**Search filters:** Date Range (dropdown: Job Date, ATD/ETD, ATA/ETA, Created Date, B/L Date, Shipment Date), two date fields (From Date and a second date field, both labelled "From Date" on the page; the second one is treated as the To Date), Branch (lookup), Department (dropdown), MBL / MAWB No., Job No. (text). Button: Submit.
**Result columns (37, confirmed with rows, wide range):** Job No, Shipment No, Subjob No, Department, First Receiving Date, HBL No, MBL No, Consignee, Container, Description, Container Type, Carrier Name, G.Weight, POD Code, POF Code, Manifest Sent, Vessel / Flight Name, POL Code, Job Status, Place of Delivery, POD ETA, ATB On, ICD Carry In Date, Wharfage Paid Date, Customs Release Date, Port Charges Generated On, Border Crossing Date, Bond Validation Date, DO Date, Chemical Permit & DG Y/N, Port Clerk, Empty Container Return Date, Truck / Trailer, Transporter, Tansad Assesed By, Assessment No, Assessment Date.
**Note:** the second date filter is labelled "From Date" on the page. This is a label defect in the reference app, not a second From date.

### R12. Pending Arrival (`PENDING_ARRIVAL`, "Pending Arrival List")
**Search filters:** Date Range (dropdown, empty by default), From Date and To Date (date text), Client (lookup, default All), Job No (text), Shipment No (text), Department (lookup, default All). Button: Submit.
**Result columns (9, confirmed with rows):** Shipment No, Job No, Shipment Date, Status, Client, ETD, ETA, Origin, Destination.

### R13. Pending Shipments (`PENDING_BOOKINGS`, "Pending Shipment List")
**Search filters:** Date Range (dropdown, empty by default), From Date and To Date (date text), Organization (lookup, default All), Shipment No (text), Department (lookup, default All). Button: Submit.
**Result columns (9, confirmed with rows):** Organization, Shipment No, Date, Status, ETD, ETA, Port of Receipt, Port of Final Destination, Department.

### R14. Shipment DSR Report (`DSR_REPORT_FORMAT2`, "Shipment DSR report")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), BL No. (text), Shipment No. (text). Buttons: Submit, Search, Options.
**Result columns (35, confirmed with rows):** Shipment No., Consignee name, Customer Ref. no, Current status, Destination, Border Point, Invoice Number, BL NO., Total no. of PCS, Cargo Desc, Container no., Weight, size, Line name, Cargo Allocation received, ETA, Discharge Date, Free Days End, Release order date, DO received date, P/Charges paid, Truck Cards Received date, T1 Ref Date, Loading date, Final Destination Arrival, Cargo Offloaded, Truck/trailer no, Assessment sent to client, Duties Paid, Duties Reflected In System, TBS Invoice Received, TBS Payment Reflected, Days Taken, Comments, Assessment Received.

### R15. Shipment DSR Report Format1 (`SHIPMENT_DSR_REPORT_FORMAT1`, "Shipment DSR report Format1")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Shipment No., BL No. (text). Buttons: Submit, Search, Options.
**Result columns (62, confirmed with rows):** Shipment No., Consignee name, Customer Ref. no, Current status, Destination, Border Point, Invoice Number, BL NO., Total no. of PCS, Package Type, Cargo Desc, Container no., Weight, Size, Line name, Cargo Allocation received, ETA, Discharge Date, Free Days End, Release order date, DO received date, P/Charges paid, Truck Cards Received date, T1 Ref Date, Loading Date, Final Destination Arrival, Cargo Offloaded, Truck/trailer no, Assessment sent to client, Duties Paid, Duties Reflected In System, TBS Invoice Received, TBS Payment Reflected, Days Disch - Load, Comments, Carry In Date, Assessment Received, Cargo Terminal, Place Of Delivery, Transporter, Delivery Note, Wharfage Received, Wharfage Paid, Shipment Type, Voyage No, Vessel Name, Department, Days CY In - Load, Declaration Date, Stuffing Completed, Loading Permission Received, Port Charges Invoice Request, Port Charges Invoice Received, Physical Verification (Local), Port Charges Received, Bond Cancellation Date, Storing Order/Drop-off Request, Storing Order/Drop-off Receive, Demurrage Invoice Request, Demurrage Invoice Paid, Empty Container Returned/Offloaded, Shipper Name.
**Note:** this is a superset of Format 2 (R14, 35 columns). It adds Package Type, Size, Cargo Terminal, Transporter, Delivery Note, Wharfage, Shipment Type, Voyage No, Vessel Name, Department, Declaration Date, port charge and storage milestones, demurrage, and Shipper Name.

### R16. Shipment Monitor (`SHIPMENT_MONITOR`, "Booking Monitor List")
**Search filters:** Date Range (dropdown), From Date and To Date (date text), Created Branch (lookup, default MUMBAI), Client, Sales Person, Department, Origin, Destination (lookups, default All), Shipment No, BL No (text), Status (dropdown, 15 values: All, Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice). Button: Submit.
**Result columns (29, confirmed with rows, Mumbai branch):** Client, Shipment No, Shipment Date, Shipment Status, Branch, Department, Controlling Branch, Job No, Subjob No, Job Date, Job Status, BL No, BL Date, Vessel, Voyage No, Salesperson, Origin, POL, ETD, POD, ETA, Destination, No of Pcs, Volume, Gross Weight, P.Sale, P.Cost, P.GP, Remarks.

**Customer Service Reports - CS status:** all 16 sub-reports read (R1 to R16). R1 (Agent Followup), R3 (Client Followup), and R7 (DSR Report) still need the gap fills noted in their entries.

**Method for the remaining screens (confirmed working):** type a wide date range, run the search, then read the header list with page text. Reports with no rows show no columns, so a wide range is needed.

## Customer Service

### 1. All Shipments (`ALL_BOOKINGS`, page 650 "List of Shipments")
**Search filters**
| Label | Type |
|---|---|
| Date Range | dropdown: Shipment Date, Job Date, ATD/ETD, ATA/ETA, Created Date |
| From Date / To Date | date (DD-MON-RR) |
| Created Branch | lookup list (default All) |
| Client | lookup list (default All) |
| Sales Person | lookup list (default All) |
| Department | lookup list |
| Origin / Destination | lookup list (default All) |
| Shipment No. | text |
| HBL / HAWB No. | text |
| Job No. | text |
| MBL / MAWB No. | text |
| Shipper | lookup list (default -Select-) |
| Consignee | lookup list (default -Select-) |
| Created User | lookup list |
| Shipment Status | dropdown (Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice) |
| Type | dropdown (Export, Import, Transhipment, Transit, Not Applicable) |

**Result columns (searchable subset)**: Client, Branch, Shipment No., Report, Department, Shipment Date, Shipment Status, Job No., Invoice No., Sales Person, Controlling Branch, B/L / HAWB No., B/L / HAWB Date, Origin, ETD, ETA, Destination (list continues below the visible area).

**Buttons**: Back, Create, Search, Submit, Options, Maximize.
**Rows selector**: 1, 5, 10, 15, 20, 25, 50, 100.

**Create form (Create Shipment)**: a 4-step wizard (Port Details, Planned / Consignment, Charge Details, Summary). Step 1 asks for the shipment type: AIR EXPORT, AIR IMPORT, LCL EXPORT, LCL IMPORT, SEA EXPORT FULL CONTAINER LOAD, SEA IMPORT FULL CONTAINER LOAD, TRANSPORTATION. Steps 2 to 4 could not be read without moving past step 1, and that step likely creates a draft shipment record in the reference app. This was cancelled from step 1. Nothing was created. Steps 2 to 4 are open for your approval.

## Accounts

Not in the original inventory pass at all — this module has no left-nav card for this login (`Module List`, confirmed via the user's own Portal page, is: Customer Service, Documentation, HR, Management, Masters, My Reports, Operations, Quotations, Sales — no Accounts, no Administrator). Reachable only via the Home dashboard's "View All Invoices" shortcut and similar quick-actions, confirming 01-fresa-analysis-notes.md's earlier finding that Accounts record access isn't gated by the left-nav card the same way other modules are. Live-verified 2026-12-07.

### AC1. All Vouchers (page `1900`, generic voucher-list template shared by every voucher type)
**Reached via:** Home → "View All Invoices" (also reachable with a different `P1900_JTM_CODE` for other voucher types — confirmed the exact same 43-column/14-filter template renders identically for `INVOICE` and a second type tried, differing only in the `Type` column's value per row, e.g. "INVOICE" vs "PURCHASE INVOICE" — this is the clone's existing generic `Voucher` engine, confirmed live).
**Search filters (14):** Date Range (dropdown), From Date, To Date (date text), Created Branch (lookup), Account (lookup), Status (dropdown), Voucher No. (text), Shipment No. (text), Book (lookup), Narration (text), COA (lookup), Category (dropdown — org category), Created By (lookup), Controlling Branch (lookup).
**Result columns (43, confirmed with rows across two voucher types):** Link (row action), Voucher No., Date, Branch, A/C Name, Controlling Branch, Report (row link), Job No., Shipment No., Status, G/L Date, Received From / Paid To, Currency, V.FCY Amount, V.Amount (INR), FCY Dr Amount, FCY Cr Amount, Dr Amount (INR), Cr Amount (INR), Period, Type, Book, COA, Ref. No., Ref. Date, Narration, Created By, Created Date, Payment Mode, Cheque/Ref No, Cheque Ref Date, Updated By, Updated Date, Ex. Rate, Category, IRN No, Reversal Note, Created User Name, VAT Invoice No., VAT Invoice Date, Job Date, Sales Person, Sales Person Branch, MBL / MAWB No., HBL / HAWB No.
**Notes:** `Period` renders like `242503(JUN)` (a fiscal-period code, not a raw date). `Book` holds values like "1.INVOICE TN" / "PURCHASE INVOICE TN" (branch/type-specific voucher book). `Category` held org-party-role values (CLIENT, CONSIGNEE, BROKER:CLIENT) in the sample rows, consistent with the clone's existing 28-value `OrgCategory` enum. `Ref. No.` held values like "CW-24-06-000079" on a Purchase Invoice row (vendor's own reference/bill number). This single confirmed structure is a major expansion over the clone's current `accounts/vouchers/[type]/page.tsx` (currently ~7 columns/5 filters) and directly supersedes/extends this session's Daily Collection-CFS build (which already added `glDate`/`book`/`exRate` to `Voucher` — this confirms those three plus ~15 more fields with no home yet: Controlling Branch, Received From/Paid To, FCY amounts split Dr/Cr, Period, Ref No/Date, Payment Mode, Cheque/Ref No + Date, Updated By/Date, IRN No, Reversal Note, VAT Invoice No/Date, MBL/HBL No).
**Not yet explored this pass:** AR/AP ageing detail screens (column-level already partially confirmed via Management's M6/M7 sections), Create (Wizard) / Create (Single) voucher forms (buttons seen, not opened).

**Confirmed inaccessible for this login (2026-12-07, second live pass):** Chart of Accounts master — no tile in the Masters list (37 tiles, re-checked directly; absent, same as the original inventory pass). Trial Balance, Balance Sheet, Profit and Loss, AR/GL Journal/VAT — these exist (confirmed as named categories in Data Backup Export's "Backup Categories" checklist, page `173`: "Report - Balance Sheet Summary", "Report - Trial Balance List", "Report - Profit and Loss Summary", "Transactions - AR Outstanding", "Transactions - GL Journal", "Report - Customer Aging Summary", "Report - Supplier Aging Summary", among ~20 total categories), but that checklist is an **export-selection tool only** — ticking a category queues it for backup/export, it is not a link into a live report viewer. No other path to an actual Trial Balance/Balance Sheet/P&L screen was found (no Masters tile, no nav card, no page reachable from the checklist). This is the same category of block as Administrator: role-gated for this standard-user login, not a missing feature in the app. Would need an admin-tier or accounts-role account to inventory further.

## Administrator

Confirmed inaccessible for this login — same finding as the original analysis (`01-fresa-analysis-notes.md`: "Settings & Administrator modules — never seen at all, role-gated for this standard-user login"). Re-confirmed 2026-12-07: no left-nav card, not listed in the user's own Portal "Module List", and no settings/admin link found under the top-bar user menu. Would need a different (admin-tier) account to inventory at all.
