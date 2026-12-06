# Reference app menu walkthrough (fresacloud.com, Asiaan Tiger Lines)

Source: read-only walkthrough, logged in as a standard user (mumimp@atl.co.in).
Nothing was created, submitted, edited, or deleted. Each page was read as text only.
Companion to `01-fresa-analysis-notes.md`.

Status legend: **Read** = page read in full. **Clone** = matching route found in
`src/app/(app)/`; "none" = no matching route folder.

---

## Module: Customer Service (10 top-level items, 26 pages read)

### 1. All Shipments
- Reference page: `ALL_BOOKINGS` ("List of Shipments"). Read.
- Purpose (menu): view all shipments by salesperson, customer and department.
- Filters: date range (Shipment, Job, ATD/ETD, ATA/ETA, Created), created branch, client, sales person, department, origin, destination, shipment no, HBL/HAWB no, job no, MBL/MAWB no, shipper, consignee, created user, shipment status, type.
- Buttons: Create, Submit. Results: "List of Bookings", row count selector.
- Clone: `bookings/` exists (`bookings/[id]` confirmed; list page not checked).

### 2. Enquiry Sheet
- Reference page: `ENQUIRY_SHEET`. Read.
- Purpose: track client enquiries about cargo movement.
- Filters: date range (Confirmed, Created, Enquiry, Job, Shipment dates), branch, client, sales person, department, origin, destination, enquiry no, created user, enquiry status (All, Approved, Booking not created, Budgetary, Confirmed, Job not created, Pending, Quote not created).
- Buttons: Create, Submit. Summary tabs: Salesperson Wise Summary, Department Wise Summary.
- Clone: `customer-service/enquiries` and `enquiries/new` exist.

### 3. HBL/HAWB Draft to Shipment (AI)
- Reference page: page 2710, titled "HBL Upload List". Read.
- Purpose (menu): upload HBL/HAWB documents, extract shipment data with AI, create shipment records.
- Filters: date range (required), from/to date (required). Button: HBL Upload.
- Current state: "No data found" (no uploads yet).
- Clone: none. The clone has an AI extraction module under `documentation/ai-extraction`, but it stores files and asks the user to type the values; no AI call is made.

### 4. Pricing Dashboard
- Reference page: `PRICING_DASHBOARD`. Read.
- Purpose (menu): open enquiry report and enquiry status statistics.
- Filters: date range, branch, client, sales person, department, origin, destination, enquiry no, created user, enquiry status (Created, Draft, Verified, Pending, Approved, Confirmed, Sent for review, Quoted, Follow-up 1, Follow-up 2, Follow-up 3, Cancelled, Lost, Budgetary, Floated, No response).
- Two views: Open Enquiry Report and Quotation status-wise statistics (chart).
- Clone: none.

### 5. Sailing Schedule
- Reference page: `SSD_LIST` ("Sailing Schedule List"). Read.
- Purpose (menu): weekly/monthly schedule of cargo movements.
- Filters: ETD from/to, carrier, vessel name, sailing no, POL, POD.
- Buttons: Report, Sailing Schedule Upload, Create.
- Clone: none.

### 6. Shipment - Agent EDI
- Reference page: page 672 ("Agent EDI Shipment List"). Read.
- Purpose (menu): generate Agent EDI XML and download it.
- Filters: date range (ATA/ETA, ATD/ETD, Created, Job, Shipment), created branch, client, sales person, department, origin, destination, shipment no, HBL/HAWB, job no, MBL/MAWB.
- Shipment status list: Booked, Received, Loaded, Sailed, Departed, Arrived, Unloaded, Delivered, Cancelled, Closed, Opened, Picked Up, ROT Received, Ready to Invoice.
- Clone: none (`Operations` and `Documentation` folders exist, but no EDI export screen was found).

### 7. Shipment Costing Search
- Reference page: `SHIPMENT_COSTING_SEARCH`. Read.
- Purpose (menu): shipments with charge details and shipment details.
- Filters: date range (Shipment, Job, ATD/ETD, ATA/ETA, Created), created branch, client, sales person, department, origin, destination, shipment no, shipper, consignee, created user, status, type (Export, Import, Transhipment, Transit, Not Applicable).
- Report: primary report "Mikes Shipments - Sales". Actions: Go, Reset.
- Grid columns (34): origin, client, destination, shipment no, shipment date, branch, status, department, job no, subjob no, job date, job status, voucher no, BL no, BL date, vessel, voyage, sales person, POL, POD, ETD, ETA, no. of pcs, gross weight, volume, P.Sale, P.Cost, P.GP, created on, PP/CC, hazardous, hazardous type, created user, remarks.
- Costing panel: "Selected Shipment No." Formula shown: Sale = Qty x Amount per unit x Ex.Rate; Cost = Qty x Amount per unit x Ex.Rate.
- Clone: none (job-level costing is in `accounts/` and `bookings/`; this search screen was not found).

### 8. Shipment Tracking
- Reference page: page 666 ("Shipment Tracking"). Read.
- Purpose (menu): track shipments across branches and inform customers.
- Filters: same as Agent EDI, plus type.
- Clone: none (no tracking screen; there is `operations/track-trace`, not checked yet).

### 9. Warehouse Dock Schedule Report
- Reference page: page 693 ("Dock Schedule Report"). Read.
- Purpose (menu): view warehouse dock schedule and create or update it.
- Filters: date range, client, vehicle no, container no. Buttons: Create, Submit.
- Clone: none.

### 10. Reports - CS (sub-menu, 16 reports)
Module home page `P190_ID:66`. Read.

| # | Report | Reference page | Filters / notes |
|---|---|---|---|
| a | Agent Followup | `AGENT_FOLLOWUP` ("Agent Followups") | date range, origin agent, shipment no |
| b | Buyer Consolidation Report | `BOOKING_LIST` | date range, department, client, sales person, status, shipment no |
| c | Client Followup | `CLIENT_FOLLOWUP` | date range, client, shipment no |
| d | Clientwise GP | `CLIENTWISE_GP` | date range, client |
| e | Clientwise GP With Job Details | `CS_CLIENTWISE_GP_WITH_JOB` | date range, client, job no |
| f | Consol Report | `CONSOLE_REPORT` | date range, agent, job no, shipment no |
| g | DSR Report | `DSR_REPORT` | many date fields, branch, client (required), sales person, department, origin, destination, job no, MBL, job status (incl. Exit, MOFAIC, Customs), shipment no, HBL, container no, created user. Formats: "1. Initial Format", "1. International Panels Shipment Report", "2. SPIRIT DSR" |
| h | Job List - CS | `JOB_LIST` ("Job List Report") | date range, department, client, sales person, status, job no, shipment no |
| i | KPI Report for Shipment and Job | `KPI_REPORTFORMAT` | date ranges, branch, client, department (required), shipment no, HBL, job no, KPI status |
| j | KPI Status with Shipment and Job details | `SHIPMENT_JOB_KPI_LIST_STATUS` | completed and expected KPI dates, branch, client, KPI list, expected status, KPI completed, remarks; button "Booking List" |
| k | KPI Status with Shipment and Job details, Format 1 | `JOB_SHIPMENT_KPI_DETAILS` | job/shipment date ranges, branch, department, MBL, job no |
| l | Pending Arrival | `PENDING_ARRIVAL` | date range, client, job no, shipment no, department |
| m | Pending Shipments | `PENDING_BOOKINGS` ("Pending Shipment List") | date range, organization, shipment no, department |
| n | Shipment DSR Report | `DSR_REPORT_FORMAT2` | date range, BL no, shipment no |
| o | Shipment DSR Report Format1 | `SHIPMENT_DSR_REPORT_FORMAT1` | date range, shipment no, BL no |
| p | Shipment Monitor | `SHIPMENT_MONITOR` ("Shipment Monitor") | date range, created branch (default MUMBAI), client, sales person, department, origin, destination, shipment no, BL no, status |

Clone for all 16: none. Only the Enquiry form and the masters list exist; no report screens were found in `src/app/(app)/`.

---

## Customer Service summary

- Reference: 10 main items, of which 9 open list screens and 1 opens the 16-report submenu. In total 26 pages.
- Clone: covers 1 of 10 items (Enquiry), partly. The other 9 items and all 16 reports are missing.
- Common pattern: almost every screen is a filter form with a Submit button and a results table. Many have a Create button. Reports take required fields such as client or department.

## Module inventory (top bar and each module home page)

The top bar shows 9 modules: Customer Service, Operations, Documentation, HR, Management, Quotations, Sales, Masters, My Reports. The clone has 11 modules: those 9 plus Accounts, Settings, and Administrator. Accounts, Settings, and Administrator are not on the reference top bar for this user.

| Module | Home page | Items on home page | Status |
|---|---|---|---|
| Customer Service | P190_ID:2 | 10 (incl. Reports - CS with 16 sub-reports) | Done (see above) |
| Operations | P190_ID:3 | 15 | Pending |
| Documentation | P190_ID:4 | 20 | Pending |
| HR | P190_ID:6 | 4 | Pending |
| Management | P190_ID:7 | 8 | Pending |
| Quotations | P190_ID:13 | 5 | Pending |
| Sales | P190_ID:20 | 10 | Pending |
| Masters | MASTER_LIST (page 201) | 37 | Pending |
| My Reports | page 319 | 0 (lists the user's saved reports) | Pending |

### Operations (home P190_ID:3)
Carting; Container Load List; Container Load Plan Summary; Daily collection report - CFS; Export Cargo Receipt List; Export Container Loading; Export Container Movement; Import Cargo Delivery; Import Container Unloading; Operation Dashboard; Operations Dashboard Based on Job Status Wise; Outstanding Cargo Summary Report; Pending Cargo Report Export; Pending Cargo Report Import; Sector/POD Wise Carting Report.

### Documentation (home P190_ID:4)
All Jobs; BOE Dashboard; Bulk Cost Entry; CCN FWB/FHL EDI Job List; CGM EDI Vessel List; Cargo Tracking - Air; Charge Template List; Container No. Upload; Container Transport Upload; Export-Air; IAL EDI Job List; Job Download; MBL & HBL Analyzer (AI); Payment Request Monitor; Sea Export-FCL; Sea Export-LCL; Truck Position Upload; Update DO - Closed Job; Voucher Batch Processing; Reports - Docs.

### HR (home P190_ID:6)
Employee Master; Leave Request; Pay Roll; Salary Upload - Payroll; Reports - HR.

### Management (home P190_ID:7)
All Jobs-MIS; Complaints; Data Backup Export; Management Dashboard; Management Dashboard Reports; User Access; User wise performance; Reports - MIS.

### Quotations (home P190_ID:13)
All Quotations; Online Tariff Master; Vendor Quotation Analyzer (AI); Zip Distance Master; Reports - Quotation.

### Sales (home P190_ID:20)
Call Sheet; Client Request List; Lead; Rate Charges; Sales Budget; Sales Call Dashboard; Sales Dashboard; Shipments List-Sales; Visiting Card Data Extractor (AI); Reports - Sales.

### Masters (page 201, "Master List")
37 entries, A to Z: AWB Stock Master; Activity Master; Address Search; Airport; Attachments Search; Blocked Organization List; Category Master; City; Clause Master; Commodity; Contacts Search; Container Inventory; Container Type; Country; Currency; Custom Report Master; Designation; Division; Favorites; HS Codes; Landport; Notifications; Organization; Organization Group List; Pack; Port Clause Map; Ports; Rate Basis; Region; Sales Call Activity; Seaport; Storage Slab Master; Tracking Users; Vessel List; Voyage Master List; WhatsApp SMS History; Zone.

### My Reports (page 319)
Shows "All available my reports". No items on the home page.

Walkthrough progress: Customer Service complete (26 pages). Operations complete (15 pages). Documentation complete (20 menu items plus the 22-item Reports - Docs submenu). HR complete (see below). Management complete (see below). Quotations complete (see below). Sales complete (see below). Masters complete (see below). My Reports complete (empty for this user). Walkthrough of the visible menus is finished. Accounts, Settings, and Administrator are not visible for this user.

## Masters: all 37 pages read

Most masters are simple lists with a Search button, a Create button, and a results table. The columns are listed where they matter for the clone.

| # | Master (reference) | Reference page | Key columns / notes | Clone |
|---|---|---|---|---|
| 1 | AWB Stock Master | `AWB_STOCK_LIST` | airline, AWB no, status (allocated, available). Buttons: Create, Allocate/De-Allocation | none |
| 2 | Activity Master | `ATY_LIST` ("Activity List") | activity list. Used for container and job activities | `operations/containers` has an activity log; no master |
| 3 | Address Search | `ADR_LIST` | address by table (organization etc.), name, type (primary, secondary), status, address, phone, fax, email, mobile, country, port | `organization address` part of masters |
| 4 | Airport | `APT_LIST` | name, status, code, IATA, ISO, EDI, country, region, zone. Global list | `ports` in masters (`src/lib/masters`) |
| 5 | Attachments Search | `ATT_LIST` ("Attachment List") | date range (created, date, expiry, issue, follow-up, received, sent), name, ref no, public flag, type (internal/external), voucher type and no, job, shipment, enquiry and quote no. Download ZIP of selected attachments | `masters/attachments-search` exists |
| 6 | Blocked Organization List | `114` | blocked organizations with code, status, group, categories, branches, salesperson, country, port, GST/VAT/PAN, TAN/MSME, and more | `masters/blocked-organizations` exists |
| 7 | Category Master | `CGM_CATEGORY_LIST` ("Category List") | editable grid: category code and name, status, master (Asset Master or Organization Master). About 20 entries (for example CFS, Agent, Airline, Client, Supplier) | `masters/[entity]` generic list |
| 8 | City | `CTY_LIST` | city master list | `masters/[entity]` |
| 9 | Clause Master | `CMA_LIST` | clauses, stamps and provisions | `masters/[entity]` (clause master) |
| 10 | Commodity | `CMD_LIST` | commodity list | `masters/[entity]` |
| 11 | Contacts Search | `CTC_LIST` | contacts per organization: organization code and name, name, designation, department, type, status, email, phone, mobile, fax, city, country | `organization contacts` part of masters |
| 12 | Container Inventory | `CONTAINER_INVENTORY` | container no, status, lease type, purchase and on/off-hire dates and locations, lease amount, currency, sticker, container type, lease organization | none |
| 13 | Container Type | `CTM_LIST` | code, name, status, ISO code, TEU, length, width, height, max weight | `masters/[entity]` (container type) |
| 14 | Country | `CNY_LIST` | code, name, status, short name, region code, local currency, dialing code, AWB currency | `masters/[entity]` |
| 15 | Currency | `CRY_LIST` | code, name, status, symbol, decimal places, prefix, suffix, number to basic | `masters/[entity]` |
| 16 | Custom Report Master | `CUSTOM_REPORT_MASTER` | choose a report name to set column alignment | none |
| 17 | Designation | `DSN_LIST` | 3 entries: Accounts Manager, CEO, Management | `masters/[entity]` (designation) |
| 18 | Division | `DVN_LIST` | 4 entries: Clearance, Freight Forwarding, Transport, Warehouse | `masters/[entity]` (division) |
| 19 | Favorites | `UBM_LIST` ("Bookmark List") | user bookmarks. Button: Add | none |
| 20 | HS Codes | `HSC_LIST` ("HS Code List") | HS code list | `masters/[entity]` |
| 21 | Landport | `LPT_LIST` | 8 entries (land ports and inland container depots in UAE, Yemen, India, Lebanon) with type, country, region, zone | `masters/[entity]` |
| 22 | Notifications | `NTF_LIST` ("Notification List") | recent notifications | `notifications` (sidebar) exists |
| 23 | Organization | `ORG_LIST` ("Organization List") | full organization master: group, primary type, categories, branches, salesperson, country, port, phone, website, VAT/TRN, email, PAN, state code, GST, city, territory, language, zone code, region code, contact person, network/group, MSME, TAN, ref ID, import code. Buttons: Create, Create Using GSTIN. Filters: organization name, group, code, salesperson, branch | `masters/organizations` (list, new, edit) exists |
| 24 | Organization Group List | `ORG_GROUP_LIST` | code, name, type (client, consignee, forwarder, agent) | `masters/[entity]` (organization group) |
| 25 | Pack | `PCK_LIST` ("Pack Master List") | code, name, status. Examples: bags, bales, barrel, blocks, boxes, bundle, carton box, cartons, cases | `masters/[entity]` |
| 26 | Port Clause Map | `CLAUSE_PRT_MAP` ("Clause Port Map") | map clauses, stamps and provisions to ports. Currently empty | none |
| 27 | Ports | `PRT_LIST` ("Port Master List") | code, port name, status, country, region, zone, type (AIR, SEA) | `masters/[entity]` (ports; the clone has one Location table for all types) |
| 28 | Rate Basis | `RBM_LIST` | code (ACTUAL AT, CBM, KGS, LS, MIN, MTS, N, P1TON, P10TON, and more), name, status, type | `masters/[entity]` |
| 29 | Region | `RGN_LIST` ("Region List") | region code and name. Currently empty | `masters/[entity]` |
| 30 | Sales Call Activity | `SALES_ACTIVITY_LIST` | line no, display name, status, return value. Examples: telecall and visit types | none |
| 31 | Seaport | `SPT_LIST` | code, name, status, IATA, ISO, EDI, country, region, zone, type (SEA) | `masters/[entity]` |
| 32 | Storage Slab Master | `STORAGE_SLAB_LIST` | storage slab rates by branch and department, with expiry date and amount. Currently empty | none |
| 33 | Tracking Users | `TUM_LIST` ("Tracking Users List") | client tracking users. Currently empty | none |
| 34 | Vessel List | `VESSEL_LIST` | code, name, status, type, year built, IMO no, size, draught, nationality, created and updated by/on. 3 vessels | `Vessel` model exists |
| 35 | Voyage Master List | `644` | voyage master list. Currently empty | `Voyage` model exists |
| 36 | WhatsApp SMS History | `112` ("Whatsapp SMS History") | filters: date range, shipment, job, MBL, template, type, mobile, department, client. Currently empty | `NotificationLog` exists (stubbed, no WhatsApp sending) |
| 37 | Zone | `ZON_LIST` ("Zone List") | billing lines by zone with a total (about 132,520 in this sample) | none |

**Clone mapping for Masters (verified against `src/lib/masters/registry.ts`). This replaces the Clone column in the table above, which was written before this check.**

The clone's generic master screen (`masters/[entity]`) supports these registry keys:
- Covered: Country (`countries`), City (`cities`), Currency (`currencies`), Container Type (`container-types`), Commodity (`commodities`), Charge (`charge-masters`), Account (`chart-of-accounts`), EDI Format (`edi-formats`), Vessel (`vessels`), Voyage (`voyages`), Zone (`zones`), Region (`regions`), Rate Basis (`rate-basis`), HS Code (`hs-codes`), Pack (`packs`), Division (`divisions`), Designation (`designations`), Category (`categories`), Organization Group (`organization-groups`), Clause (`clauses`), Employee (`employees`).
- Ports, seaports, landports, and airports: one `locations` master with a type field (AIRPORT, SEAPORT, LANDPORT, PORT). The reference has these as four separate masters.
- Separate routes outside the registry: Organization (`masters/organizations`, list, new, edit), Blocked Organization (`masters/blocked-organizations`), Attachments Search (`masters/attachments-search`), Notifications (top-bar bell, `NotificationBell`).
- Not in the clone yet: AWB Stock, Activity Master, Address Search, Contacts Search (these are sub-forms of Organization in the clone), Container Inventory, Custom Report Master, Favorites, Port Clause Map, Sales Call Activity, Storage Slab Master, Tracking Users, WhatsApp SMS History (the clone has a stubbed NotificationLog, not a master list).

Notes on the Masters list:
- Many master names in the reference are not the same as the clone's names. For example, the reference calls the sea port "Seaport", while the clone has one Location table with a type column.
- The reference uses data from the live company, so the lists show real records. These notes do not copy any of them.

## My Reports

Page 319, "My Reports": shows "All available my reports". The list is empty for this user, so there are no saved reports to walk.

## Sales: pages read

| Menu item | Reference page | What it shows | Filters / buttons | Clone |
|---|---|---|---|---|
| Call Sheet | `CALL_SHEET` ("Call Sheet List") | sales calls. Two report views: "Initial Format" and "Sales Call Overview" | date range, salesperson, client, call activity, created user, status (Active, Booked, Cancelled, In Progress, Prospect, Call Planned). Button: Create | none |
| Client Request List | `CLIENT_REQUEST_LIST` ("Client List") | organizations created by the current user (code, name, status, type, category, port, vendor code) | none. Shows the user's own created clients | `administrator` / `masters` partly; no dedicated screen |
| Lead | `LEAD_LIST` ("Sales Lead List") | sales leads | date range (created, followup, updated, with 25 presets), services, salesperson email (required), status, client, country, address, colour (green, red, yellow). Button: Create | none |
| Rate Charges | `RATE_CHARGES_LIST` ("Tariff Sheet") | rate charges, grouped by owner and client | Report settings with control breaks by owner and client. Button: Create | none |
| Sales Budget | `SBD_LIST` ("Sales Budget List") | yearly sales budget by salesperson and currency | Button: Create. "Sales Budget Report" tab | none |
| Sales Call Dashboard | `SALES_DASHBOARD` ("Sales Dashboard Format1" / "Sales Call Dashboard") | salesperson target chart | date range, salesperson, branch, client | none |
| Sales Dashboard | `SALES_DASHBOARD_NEW` | dashboard with 6 report buttons: Closed Job Report, Job Summary Report, Open Enquiry Report, A/R Receivables Ageing Report, Open Leads, GP Statistics (pie chart). Filters: date fields, branch, salesperson, client, open job status | none |
| Shipments List-Sales | `ALL_SHIPMENT_SALES` ("Shipment List - Sales") | shipment list limited to the user's mapped employees | same filters as All Shipments, with department, origin, destination, shipper, consignee, status, type | none |
| Visiting Card Data Extractor (AI) | `VISITING_CARD_LIST` ("Visiting Card List") | scanned business cards, data saved to the organization | button: Scan Visiting Card. No data yet | none |
| Reports - Sales | `P190_ID:24` | sub-menu of 11 reports, below | — | none |

Reports - Sales sub-menu (11 items, all read):
1. **A/R Aging (Customerwise)** (`AR_AGING_CUSTOMERWISE`): created branch, chart of account (debtors restatement, sundry debtors, misc. charges, income tax refund), organization, to date, outstanding basis (as of today or as of a given date), currency, controlling branch, salesperson. Views: Initial Format, Subledger Wise OS Report.
2. **Call History** (`CALL_HISTORY`): date range, salesperson, client (required).
3. **Client Not Visited for 30 days** (`CLIENT_NOT_VISITED`): date range, salesperson.
4. **Lost Client Report** (`LAST_CLIENT_REPORT`): date range, salesperson, "lost based on" (number of days, number of shipments, client revenue slippage %), percentage. Help notes explain each rule.
5. **Profitability Report** (`PROFITABILITY_REPORT`, "Salesperson Job Profitability Report"): date range (required), job close or job date, salesperson.
6. **Sales Call Target Customer List** (`SALES_CALL_CUSTOMER_LIST`): salesperson, client, origin, destination.
7. **Salesman Performance Report** (`418`, "Salesperson Performance Details"): date range, salesperson. Sub-views: Call List, New Client List, Shipment List, Outstanding.
8. **Salesperson Performance Format1** (`SALESPERSON_PERF_FORMAT1`): date range (required), job or shipment date, salesperson, department.
9. **Salespersonwise Invoice** (`SALESPERSONWISE_INVOICE`): date range, salesperson, organization. Lets salespeople verify or reject invoices assigned to them.
10. **Salespersonwise Voucher Report** (`SALESPERSONWISE_VOUCHER_REPORT`): branch, voucher type, account, status, voucher no, shipment no, book, narration, COA, category (about 27 party categories such as agent, airline, bank, broker, buyer, carrier, CFS, client, consignee, shipper), created by, salesperson, controlling branch.
11. **Speed of Invoice** (`SPEED_OF_INVOICE`): date range, salesperson. Days between job posting and invoice.


Clone for Sales: none of these screens was found. `src/app/(app)/quotations` and `src/app/(app)/accounts` are the nearest matches for invoices and vouchers.

## Quotations: pages read

| Menu item | Reference page | What it shows | Filters / buttons | Clone |
|---|---|---|---|---|
| All Quotations | `ALL_QUOTATIONS` (page 2401) | list of quotations | date range, client, branch, sales person, quote status, department, quote no, created user, origin, destination, INCO terms, carrier, container type. Buttons: Create, Submit | `quotations/list` and `quotations/list/[id]` exist |
| Online Tariff Master | `QTC_LIST` ("Online Tariff Master List") | tariff lines: branch, department, organization, line no, status, description, OFD, INCO term, unit, qty from and to, origin, destination, sale, sale min, sale max, remarks. Button: Create. Shows one sample line | none found |
| Vendor Quotation Analyzer (AI) | page 972 | upload freight quotations for AI comparison | date range; button: Upload. No data yet | none |
| Zip Distance Master | `ZPD_LIST` ("Zip Distances List") | zip-to-zip distances | none; no rows shown | none |
| Reports - Quotation | `P190_ID:667` | sub-menu of 1 report | see below | none |

Reports - Quotation sub-menu: **All Quotations Chargewise** (`ALL_QUOTATIONS_CHARGEWISE`, page 2411). Shows the same quote list with the charge break-up. Filters match All Quotations, plus department and quote status with the full 16-value list (Created, Draft, Verified, Pending, Approved, Confirmed, Sent for review, Quoted, Follow-up 1 to 3, Cancelled, Lost, Budgetary, Floated, No response).

Clone quotation routes exist (`quotations/list`). Compare fields later.

## Management: pages read

| Menu item | Reference page | What it shows | Filters / buttons | Clone |
|---|---|---|---|---|
| All Jobs-MIS | `ALL_JOBS` (same screen as Documentation's All Jobs) | list of all jobs with the same filters and about 90 operational statuses | Upload Manifest, Create | `bookings` and `operations` partly; no matching MIS list found |
| Complaints | `CML_LIST` ("List of Complaints") | complaints raised by users | category (Shipment/Job, Voucher, Organization, Employee), date range, status (Opened, Closed, Pending, Cancelled) | none |
| Data Backup Export | page 173 ("Data Backup & Export") | request an export of company data as Excel/CSV | 21 categories, selected with checkboxes, plus Request Backup. Master Data (6): COA, Employee, Organization, Organization Address, Organization Contacts, Payroll. Reports (10): Balance Sheet Summary, Customer Aging Summary, Invoice and Credit Note, Job List, Profit and Loss Summary, Purchase Invoice and Credit Note, Quotation List, Shipment List, Supplier Aging Summary, Trial Balance List. Transactions (5): AP Outstanding, AR Outstanding, GL Journal, VAT IN, VAT OUT. Limits: one request per day, files ready by 5:00 AM the next day, links valid 48 hours | none |
| Management Dashboard | `MGMT_DASHBOARD` | charts: number of shipments, jobs, enquiries and quotes by department and month; enquiry vs quote vs booking vs job funnel; monthly P.GP; top 10 customers by GP and by volume; job month vs TEUs. Filters: from/to date, department, branch | none |
| Management Dashboard Reports | `MANAGEMENT_DASHBOARD_REPORTS` ("Management Dashboard - Reports") | 11 report buttons: Open Leads, Pending Claims, Daily Job Summary, GP Statistics (pie chart), Open Enquiry Report, Invoice Status Report, Accounts Receivable Report, Accounts Payable Report, Open Job Status, Job Summary Report, and one more. Filters: date range, branch, client, sales person, department | none |
| User Access | `USERACCESS` ("List of Users") | user master list: name, display name, status, company, type, login, email, voucher rights, change base company, activity. Filter status not in BLOCK. Button: New User Request. Shows the Fresa subscription key on the page (not copied here) | none (the clone's `administrator/users` is the closest match) |
| User wise performance | `USER_WISE_PERFORMANCE` | per-user counts of enquiries, quotes, shipments, jobs and voucher creation. Button: Monthly Attachment Storage | none |
| Reports - MIS | page `P190_ID:35` | sub-menu of 11 reports, below | — |

Reports - MIS sub-menu (11 items, all read):
1. **All Shipment summary based on G/L date** (`667`): date range, branch, client, sales person, department, origin, destination, shipment, HBL, job and MBL numbers, shipper, consignee, created user, status, type. Button: List of Bookings.
2. **Client Department Wise Profitability** (`CUSTOMER_SEGMENT_PROFITABILITY`): date range, client, department.
3. **Client Wise Profitability** (`CUSTOMER_PROFITABILITY`): date range, client.
4. **Consolidated Profitability** (`CONSOLIDATED_PROFITABILITY`): date range, branch, division (Clearance, Freight Forwarding, Transport, Warehouse), department, client, salesperson. Sub-views: Job Vouchers Breakup, Job Vouchers All, Pending Vouchers, Pending Provisions.
5. **Departmentwise Monthwise Summary** (`1431`): date range (job date, ETD, ETA), branch, job no, department. Pivot view.
6. **KPI Report** (`KPI_REPORT`): from and to date (both required), flight no, MAWB, HAWB, shipment no, job no.
7. **Salesman Profitability** (`SALESMAN_PROFITABILITY`): date range, created branch, salesperson.
8. **Salesperson Performance with Departmentwise** (`SALESPERSON_DEPT_PERFORMANCE`): date range, created branch, salesperson, department.
9. **Top-N Report** (`TOPN_MIS_REPORT`): date range, top N, client, department, job. Shows top clients.
10. **Tradelane Profitability** (`TRADELANE_PROFITABILITY`): date range, POR, POF.
11. **Weekly and Monthly Reports** (`WEEKLY_REPORTS`): branch, type (job details, shipment details, salesperson call sheet, accounts receivable, accounts payable, bank/cash balance), job close or job date. Note on the page: GL date is as of the to-date, but outstanding amounts are as of today.

Clone for Management: none of the Management dashboards, complaints, backup or MIS reports were found under `src/app/(app)/management/`, which has only a `dashboard` folder (not compared yet).

## HR: pages read

| Menu item | Reference page | What it shows | Filters / buttons | Clone |
|---|---|---|---|---|
| Employee Master | `EMP_LIST` ("Employees List") | employee list: name, branch, code, type, designation, department, birth date, employment type, gender, grade, join date, mobile, status | name, branch, status (Active, Invalid, Block). Button: Create | `hr/employees` exists |
| Leave Request | `LEAVE_REQUEST` ("Leave form List") | leave applications | date ranges (requested date, return to work, next 1 year), branch. Three tabs: Leave Applied/Pending, Leave Approved, Leave Rejected/Cancelled. Button: Create | `hr/leave-requests` exists |
| Pay Roll | `PAY_ROLL` ("Pay Roll List") | payroll rows per employee and salary month | employee name, salary month (monthly list from Nov 2021 to Sep 2026), salary date. Buttons: Prepare Payroll, Copy Payroll, Create, Submit. Columns: code, designation, department, branch, salary month and date, date of joining, UAN no, PAN no, bank name, account name, casual, privilege and sick leave counts, working days, earnings, deductions, salary amount, currency, Dr/Cr, payment type, pay name, cheque/ref no and date, voucher no, remarks | `hr/payroll` exists |
| Salary Upload - Payroll | `SALARY_LEDGER_UPLOAD` ("Salary Ledger List") | salary ledger entries | branch, salary date, employee. Button: Upload (CSV upload, configured headers) | none found |
| Reports - HR | page `P190_ID:724` | sub-menu of 2 reports | see below | none found |

HR Reports sub-menu:
- **Annual Leave Report** (`ANNUAL_LEAVE_REPORT`): filters branch, status, name. Columns include joining date, allowance, basic and total salary, last leave dates, leave salary paid up to, accrued gratuity, accrued leave days and salary, mobile, leave history.
- **Documents Summary** (`EMP_DOCUMENT`, titled "Employees Documents Summary" / "Documents Expiry Summary"): filters from and to date, document type. Shows document expiry dates per employee.

Note: the reference HR pages show real employee names, salaries and contact details. Only the screen structure is recorded here; no personal data is copied into these notes.

## Operations: pages read

| Menu item | Reference page | What it shows | Filters / buttons | Clone |
|---|---|---|---|---|
| Carting | `CARTING_LIST` ("Carting List") | list of cargo received at CFS | date range, branch, client, sales person, department, origin, destination, carting no, consignee, shipper; buttons: Create Shipment from Multiple Carting, Attach/Detach Carting, Create | none |
| Container Load List | `CONTAINER_LOAD_LIST` | shipments with port pair, not yet linked to a job | date range, department (LCL Export, Sea Export FCL), status, POL, POD, vessel, voyage, job/shipment/BL no. Report settings with control breaks (job, vessel, voyage, ETD, cutoff) | none |
| Container Load Plan Summary | `CONTAINER_LOAD_PLAN_SUMMARY` | expected/received weight and volume per POD (18 rows) | ETD range, department, POD. Columns: local, transhipment, total, planned weight/volume | none |
| Daily Collection report - CFS | page 1012 | collections from invoices (CFS) | date range | none |
| Export Cargo Receipt List | `EXPORT_CARGO_RECEIPT` | export cargo received | date range, client, sales person, status, department (air, LCL, sea FCL), origin, destination, BL no | none |
| Export Container Loading | `EXPORT_CONTAINER_LOADING` | containers loaded, checked against manifest | date range, department (LCL/SEA export and import), job, container no, CFS, terminal; filter "Loaded Date is not Entered" | none |
| Export Container Movement | `EXPORT_CONTAINER_MOVEMENT` | container movement and activity | date ranges, department, job, container, shipment; pickup code (Empty Depot, Delivery Location, Yard, Container Terminal); delivery code; client | none |
| Import Cargo Delivery | `IMPORT_DELIVERY` ("Import Delivery List") | delivery of import cargo | date range, client, sales person, status, department (air, LCL, sea import), origin, destination, shipment no, BL no | none |
| Import Container Unloading | `IMPORT_CONTAINER_UNLOADING` | unloading of import containers | date range, department (LCL/SEA import), job, container, CFS, terminal; filter "Cargo Unpack Date is Not Entered" | none |
| Operation Dashboard | `OPERATIONS_DASHBOARD` | dashboards: KPI status for open jobs, open job status, pending claims, invoice status, closed job, job summary | date range, branch, department, client, controlling branch (Mumbai, Chennai, Tuticorin), account, job status, voucher no, job no | none |
| Operations Dashboard Based on Job Status Wise | `DASHBOARD_JOB_STATUS_WISE` | job counts by status | date range, branch, created by | none |
| Outstanding Cargo Summary Report | `CARGO_SUMMARY` ("Cargo Summary Report") | carting details report list | date range, client, sales person, status, department, origin, destination, shipment no | none |
| Pending Cargo Report Export | `PENDING_CARGO_REPORT_EXP` | export shipments received but not linked to a master job or container | "as on" date (required), client, sales person, department (required: LCL export, sea export FCL), origin, destination, shipment no, HBL | none |
| Pending Cargo Report Import | `PENDING_CARGO_REPORT_IMP` | import version of the above | as on date (required), client, sales person, department (required: LCL import, sea import FCL), origin, destination, shipment no, HBL | none |
| Sector/POD Wise Carting Report | page 1014 ("Sector wise report") | carting list by sector and POD | date range, created branch (required, default Mumbai), department (required, default LCL export), POD | none |

Operations summary: 15 pages, all report or list screens with filters. No create or submit actions were used.

**Clone mapping for Operations (corrects the Clone column above, which was written too early):** the clone already has route folders for most of these. Matched by name only; the fields and filters were not compared yet.

| Reference item | Clone route found in `src/app/(app)/operations/` |
|---|---|
| Carting | `carting` |
| Carting by POD (Sector/POD Wise Carting Report) | `carting-by-pod` |
| Container Load List | `container-load-list` |
| Container Load Plan Summary | `container-load-summary` |
| Daily Collection report - CFS | `daily-collection-cfs` |
| Export Container Loading and Export Container Movement | `containers` (container list and detail `containers/[id]`) |
| Operation Dashboard and Operations Dashboard Based on Job Status Wise | `dashboard` (second dashboard not confirmed) |
| Outstanding Cargo Summary Report | `outstanding-cargo` |
| Pending Cargo Report Export | `pending-cargo-export` |
| Pending Cargo Report Import | `pending-cargo-import` |
| Import Cargo Delivery and Import Container Unloading | no matching folder found |
| Export Cargo Receipt List | no matching folder found |
| Track & Trace (clone only, not in reference Operations) | `track-trace` |

## Documentation: pages read so far

| Menu item | Reference page | What it shows | Notes |
|---|---|---|---|
| All Jobs | `ALL_JOBS` (page 850) | list of all jobs | buttons: Upload Manifest, Create. Filters: branch, client, sales person, department, origin, destination, job no, MBL, job status, shipment no, HBL, container no, created user, operational status (about 90 statuses, e.g. Opened, Validated, Customs, MOFAIC, Delivered, Escalated to A/c, On Demurrage). Summary: "Job Summary" |
| BOE Dashboard | `BOE_DASHBOARD` (page 940) | bill-of-entry dashboard | filters incl. BOE type list (customs declaration types, UAE: EX1-EX3, IM4-IM9, Fz transit, etc.). Button: Pending Claims |
| Bulk Cost Entry | page 1860 ("Cost Entry") is a dialog | cost entry for many shipments and jobs | Not readable as a page. Opening page 1860 directly gives an APEX error ("Dialog page 1860 cannot be rendered"). The menu opens it as a modal from the home page. Still to read from the menu. Note: this direct open created an error incident on the server (#100014745). |
| CCN FWB/FHL EDI Job List | `CCN_EDI` (page 818) | air EDI for Singapore customs | filters: date range, branch, flight name, job no, origin, destination, MAWB |
| CGM EDI Vessel List | page 931 ("CGM EDI Vessel List") | pick vessel and voyage for CGM EDI download | vessel name, voyage, origin, destination; button: Create. Note: a vessel and voyage must exist before the CGM EDI can be downloaded |
| Cargo Tracking - Air | `AIR_CARGO_TRACKING` (page 906) | track by MAWB | MAWB no and Track button |
| Charge Template List | page 923 | predefined charge templates for jobs, shipments and quotes | branch, template name, client; button: Create. No templates exist yet |
| Container No. Upload | `CONTAINER_NO_UPLOAD` (page 886) | upload container numbers from an Excel sheet | wizard: Upload Container Details, Summary. Button: Download Sample Format |
| Container Transport Upload | `TRANSPORT_UPLOAD` (page 888) | upload container handling charges and driver details from Excel | wizard: Upload Container Details, Summary. Download Sample Format |
| Export-Air | `ALL_JOBS` with department AIR EXPORT | air export jobs list | same screen as All Jobs, filtered to the department |
| IAL EDI Job List | `CCTL IAL EDI- India` (page 947) | India ICEGATE EDI | job no (required) |
| Job Download | `JOB_DOWNLOAD` (page 901) | download a job from one company or branch to another | wizard: origin company/branch, job details, destination company/branch, jobs list |
| MBL & HBL Analyzer (AI) | page 980 ("MBL & HBL Analyzer (AI) List") | upload MBL and HBL documents for AI extraction | date range; button: Upload. No data yet |
| Payment Request Monitor | `PAYMENT_REQUEST_ACCOUNTS` (page 1967, "Payment Request List") | payment requests to the team for vouchers | filters: date range, created branch, status, account, payment request no, shipment no, type (payment voucher generated/not generated, waiting for approval), created by, narration. Button: Create Payment Request |
| Sea Export-FCL | `ALL_JOBS` with department SEF | sea export FCL jobs | same screen as All Jobs |
| Sea Export-LCL | `ALL_JOBS` with department SEL | sea export LCL jobs | same screen as All Jobs |
| Truck Position Upload | `TRUCK_POSITION_UPLOAD` (page 882, "Paste Truck Position Details") | upload truck positions from Excel | wizard: Select Truck Positions, Summary. Download Sample Format |
| Update DO - Closed Job | `UPDATE_DO` (page 1023, "Closed Job - DO Update") | update DO number, DO date and status for closed export jobs | filters: job date, job close date, HBL, MBL, job no, shipment no, branch. Submit lists jobs |
| Voucher Batch Processing | `BATCH_POSTING` (page 1859, "Batch Processing") | change the status of many vouchers at once | filters: date range, department, voucher no, job no, shipment no, branch, voucher type (purchase invoice, debit note, invoice, credit note, receipt), A/C name, current status (created, verified), new status, controlling branch, created user, prepaid/collect. Changes status in bulk, so no submit was used |
| Reports - Docs | Documentation sub-menu page (URL `P190_ID,P850_BACK:53,4`) | submenu of 22 reports | listed below |

### Documentation: Reports - Docs submenu (22 items, all read)

| # | Report | Reference page | Filters / notes |
|---|---|---|---|
| 1 | Airlinewise Shipment Count | `AIRLINEWISE_SHIPMENT_COUNT` | date range, department; list "Airline-wise List Report" |
| 2 | Consol Summary Report | `CONSOLSUMMARY_REPORT` | date range (job or shipment date), department, job no, details; control break on department |
| 3 | Consol Summary Report (Export) | `CONSOLSUMMARY_REPORT_EXPORT` | same as #2, export version |
| 4 | Container Activity List | `CONTAINER_ACTIVITY_LIST` ("Container activity/location list") | date range only |
| 5 | Container Inventory Based On Origin Agent | `CONT_INVENTORY_BASED_ORG_AGENT` | date range, overseas agent |
| 6 | Container Transaction and Storage List | `CONTAINER_TRANSACTION` ("Container Transaction and Storage report") | import job date range, job no, container no. This page raised a "Leave site?" prompt because it reports unsaved changes; I left it without changing anything |
| 7 | Despatch Report | `DESPATCH_REPORT` | date range only |
| 8 | ETA Followup | `ETA_FOLLOWUP` | date range, department, client, job no |
| 9 | ETD Followup | `ETD_FOLLOWUP` | date range, department, client, job no |
| 10 | Job Check List | `JOB_CHECK_LIST` | date range, department, client, sales person, status, job no |
| 11 | Job DSR Report | `JOB_DSR_REPORT` | many date fields, department, job no |
| 12 | Job List | `JOB_LIST` (same screen as Customer Service's Job List) | date range, department, client, sales person, status, job no, shipment no |
| 13 | KPI - Shipment/Job Status Update | `LIST_OF_SHIPMENT_WITH_KPI` | date fields, shipment no, job no, HBL |
| 14 | Load List for Vessel | `LOAD_LIST_VESSEL` | vessel, carrier, job no |
| 15 | Loss Profit Job List | `LOSS_PROFIT_JOB_LIST` | job close date or job date, organization, job status (created to ready to invoice, exit, MOFAIC, customs), sales person, branch, job no |
| 16 | Nomination / Salesperson Report Details | `NOMINATION_REPORT_DETAILS` | date fields, department, job no, shipment no, flag, nomination agent, salesperson |
| 17 | Nomination / Salesperson Report Summary | `NOMINATION_REPORT` | same filters as #16; summary "Salesperson wise Summary" |
| 18 | Pending Do Report | `PENDING_DO_REPORT` ("Pending DO Report") | date range, client |
| 19 | Sailing Followup | `SAILING_FOLLOWUP` | date range, client, job no |
| 20 | Shipment/Job KPI Activity List | `KPI_ACTIVITY_LIST` ("Shipment/Job based KPI Activity") | date fields, branch, client, sales person, department, job no, shipment no |
| 21 | Tonnage Report Air | `TONNAGE_REPORT_AIR` | date fields, department (air export, air import), client, status, job/MAWB/HAWB no, group type (shipper, consignee, delivery agent, salesperson, airline), origin, destination, branch |
| 22 | Tonnage Report Sea | `TONNAGE_LIST` ("Tonnage Report - Sea") | date fields, department (LCL and sea FCL), client, status, job/MBL/BL no, group type, carrier, origin, destination |
| — | Work In Progress | menu card opens `JOB_LIST` (same screen as #12) | Menu text says "jobs by job status from opened to closed", but the card opened the plain Job List. Worth checking whether a separate page exists |

Clone for the 22 Reports - Docs items: not checked yet. The clone has no `reports` folder under `documentation/`, so all of them are presumably missing. That needs confirming.

Documentation: also the "Bulk Cost Entry" dialog (`Cost Entry` form, opened from the home card): Organization, Account name, Charge, Description, Currency, Ex-rate, Amount, Sale/Cost switch, Provider method, Tax group code, Ad-hoc, Shipment no. Buttons: Add Charge, Save and New, Save and Close, Cancel. Nothing was saved.
