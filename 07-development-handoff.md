# Development handoff: Fresa-style freight ERP clone

Audience: the development team continuing this clone.
Purpose: say what exists, what the reference app (fresacloud.com) does that the clone does not, in what order to build it, and the first task to start with.

Read this file first, then the companion files in this order:

1. `02-knowledge-status-report.md`: short architecture summary and open questions.
2. `01-fresa-analysis-notes.md`: full analysis (79 KB, the detailed reference).
3. `03-reference-menu-walkthrough.md`: menu-by-menu map of the reference app.
4. `04-reference-field-inventory.md`: field-level inventory (filters, result columns, Create forms). This is the spec source.
5. `05-irresolvable-items.md`: what could not be read, and why.
6. `06-human-review-checklist.md`: decisions and approvals still needed.

## 1. Ground rules

- The reference app is **read-only** for us. Never save, submit, upload, download, delete, or run batch actions there. Structure only: do not copy personal data (names, salaries, bank details, addresses, contact values) into the clone or into any file.
- Build against the **field inventory** (`04`), not against screenshots of the reference app.
- Every "to confirm" item in `04`/`05` needs a product owner decision before it is built.
- Do not add credentials, API keys, or the reference app's subscription key to the repo.

## 2. What the clone has today

Stack: Next.js (App Router, `src/app`), React, Tailwind, TypeScript, Prisma 7 with PostgreSQL. Cookie-session auth with bcrypt. Multi-tenant (companyId on almost every table).

Schema: 59 models, 25 enums, 16 migrations (`prisma/schema.prisma`, `prisma/migrations`).

Route coverage (`src/app/(app)`):

| Route | State |
|---|---|
| `accounts` (payables, receivables, trial-balance, vouchers) | exists |
| `administrator` (roles, users) | exists |
| `bookings`, `bookings/[id]` | exists |
| `customer-service/enquiries` | exists |
| `documentation` (ai-extraction, jobs) | exists |
| `hr` (employees, leave-requests, payroll) | exists |
| `management/dashboard` | exists (partial) |
| `masters/[entity]`, attachments-search, blocked-organizations, notification-history, organizations | exists (generic master engine) |
| `operations` (carting, carting-by-pod, container-load-list, container-load-summary, containers, daily-collection-cfs, dashboard, outstanding-cargo, pending-cargo-export, pending-cargo-import, track-trace) | exists |
| `quotations`, `quotations/list` | exists (partial) |
| **sales** | **missing** |
| **settings** | **missing** |
| **management** reports (MIS and dashboard report switcher) | partial |

Master registry (`src/lib/masters/registry.ts`): generic keys include countries, cities, currencies, container-types, locations, commodities, charge-masters, chart-of-accounts, edi-formats, vessels, voyages, zones, regions, rate-basis, hs-codes, packs, divisions, designations, categories, organization-groups, clauses, employees.

Module list (`src/lib/modules.ts`): 11 codes, including SALES and SETTINGS.

## 3. Gap analysis: reference app vs clone

Confidence: **High** = seen and recorded field by field in `04`. **Medium** = seen, fields partly recorded. **Low** = structure only.

### 3.1 Sales (missing route) : High
Reference tiles: Call Sheet, Client Request List, Lead, Rate Charges (Tariff Sheet), Sales Budget, Sales Call Dashboard, Sales Dashboard, Shipments List-Sales, Visiting Card Data Extractor (AI), Reports - Sales (11 reports).
Clone action: new route `src/app/(app)/sales` with these pages. Reuse the list, filter, and modal-form patterns from `masters` and `customer-service`.

### 3.2 Settings (missing route) : Low
Reference: not visible to a standard user. Expected contents (from the status report): company and branch setup, numbering sequences, financial periods, tax, role and permission definitions. **Needs an admin login to inspect before building.**

### 3.3 Management reports : Medium
Reference: Management Dashboard (charts), Management Dashboard Reports (switcher with 10 report buttons), Reports - MIS (11 tiles: All Shipment Summary by GL date, Client Department Wise Profitability, Client Wise Profitability, Consolidated Profitability, Departmentwise Monthwise Summary, KPI Report, Salesman Profitability, Salesperson Performance with Departmentwise, Top-N, TradeLane Profitability, Weekly and Monthly Reports), Complaints, Data Backup Export, User Access, User Wise Performance, All Jobs-MIS.
Clone action: one generic report page (filters + result grid) fed by a report template per report. Start with All Jobs-MIS (the widest grid, 60+ columns) and All Shipment Summary (49 columns).

### 3.4 Quotations : Medium
Reference: All Quotations (45+ columns, a 5-step create wizard by quotation type), Chargewise report (32 columns), Online Tariff Master (17 columns), Zip Distance Master, Vendor Quotation Analyzer (AI upload).
Clone action: complete the quote create wizard (Create Quotation step 1 types: Air Export, Air Import, LCL Export, LCL Import, Sea Export FCL, Sea Import FCL, Transportation; later steps Port Details, Container/Consignment, Charge Details, Summary). Add Online Tariff Master and Chargewise report.

### 3.5 Masters : High
All 37 reference tiles are inventoried with columns and Create-form fields in `04` (sections "Masters" and "Create forms").
Clone status: most exist in the generic engine. Check each against the inventory for missing fields. Key structural finding (from `02`): Airport, Seaport, Landport, and Ports are one table with a type column.

Known differences to fix:
- Port/Airport/Seaport/Landport forms have Type as a two-list picker (Air, Land, Sea).
- Organization master has 31 columns, a 4-step create wizard, and a separate GSTIN create flow.
- Storage Slab Edit has charge description, sale rate, tiers, and breakdown fields.
- Tracking Users uses a tabbed User Edit (Profile, Localization, Change Password, Role, Rights, Restrictions, IP Address).

### 3.6 Customer Service and Operations : Medium
Reference: Create Shipment and Create Enquiry are multi-step wizards (only step 1 was read). Operations includes container lists, carting, pending cargo, track and trace, and dashboards.
Clone action: verify the wizard steps against the reference once a read-only walkthrough of steps 2-4 is approved (see `06`, decision 1).

### 3.7 Accounts : Low for field detail, High for flow
Reference: receivables and payables (A/R aging, A/P), trial balance, vouchers. The status report records a voucher engine (one table, type-conditional fields), a credit-limit gate, a Voucher Correction Password gate, and AR/AP open-item matching.
Clone action: confirm these four rules are in the schema and the voucher pages before adding more.

### 3.8 HR : High
Reference: Employee Master (10 tabs), Leave Request (Applied/Approved/Rejected tabs), Pay Roll (Create, Prepare Payroll (WPS), Copy Payroll), Salary Ledger Upload (3-step wizard), Annual Leave Report, Documents Summary.
Clone action: check the existing `hr` pages against the 10 tabs and the WPS and Copy Payroll flows.

## 4. Build order (proposed)

Each phase ends with working pages, tests, and a short demo. Phase 1 is the first task to execute.

**Phase 1: Sales module (new route).**
- Pages: Call Sheet, Lead, Client Request List, Rate Charges (Tariff Sheet), Sales Budget, Sales Dashboard (switcher), Shipments List-Sales.
- Reports - Sales (11) as generic report pages.
- Reuse existing patterns. Add the SALES module to the nav and permissions.

**Phase 2: Management reports engine.**
- One generic report page (filters, result grid, Options, Rows).
- Templates for the 11 MIS reports and the 10 Management Dashboard Reports.
- Build All Jobs-MIS first, then All Shipment Summary.

**Phase 3: Quotations completion.**
- Create Quotation wizard (all 7 types, 5 steps).
- Online Tariff Master (17 columns, Sale and Cost sections).
- Chargewise report (32 columns).

**Phase 4: Masters gap-fill.**
- Diff each master against `04` (columns and Create-form fields).
- Add the missing fields and the Organization 4-step wizard.

**Phase 5: Customer Service and Operations wizards.**
- Only after the approval in `06`: read steps 2-4 of Create Shipment and Create Enquiry, then build them.

**Phase 6: Settings and Administrator.**
- Only after an admin-level read of the reference app (not possible with the current login).

**Phase 7: Accounts rules and HR flows.**
- Verify the credit-limit gate, voucher correction password, WPS, and Copy Payroll.

## 5. Data-model rules from the reference app (keep these)

From `02-knowledge-status-report.md`:
- One shared booking row (`BLM`) carries Enquiry → Shipment → Job forward. Same key; progressively filled status columns. Do not fork it.
- Quotation and Accounts vouchers keep their own rows, linked by reference numbers, not foreign keys.
- Organization is its own master, referenced by bookings.
- Status enums: Enquiry, Quotation, Shipment/B-L, Job/Operational, Voucher, Lead (a 15-state lead pipeline).
- Child tables for parties, dimensions, containers, charges, exchange rates, routing, customs, and history, all keyed to the booking row.
- Polymorphic sidebar tables (AuditLog, Comment, Attachment, FollowUp, NotificationLog) use `entityType` + `entityId` without foreign keys. Keep this pattern.

## 6. Shared UI engines to reuse (do not copy per page)

- **Report engine:** one page + numbered templates.
- **Report-switcher dashboard:** one filter panel + N report buttons (seen 5+ times).
- **Step-wizard shell:** Create Voucher, bulk uploads, AI analyzer screens, Create Quotation.
- **Modal create/edit forms:** most masters.
- **Tabbed detail + record sidebar:** for bookings and organizations.

## 7. Open questions for the product owner

1. Approve or refuse the items in `06`, section 1 (New User Request, Request Backup, GSTIN lookup, visiting card scan, vendor analyzer upload, Create Shipment/Enquiry steps 2 to 4).
2. Provide an admin-level reference login (or a screenshot set) to cover Settings and Administrator.
3. Confirm whether the Zone Master display in the reference app is a defect (see `06`, section 2).
4. Confirm the Chargewise and Online Tariff column lists for their final spec.
5. Confirm whether the Accounts and HR flows in `02` are in scope for this release.
6. Confirm whether the EDI syntax gap (`02`, "Deliberately not obtained") is in scope. It was not obtained.

## 8. Definition of done (every phase)

- Pages match the field inventory in `04`: same filters, same result columns, same Create-form fields and required markers.
- No personal data in seed files or fixtures; use generated test data.
- Permissions: the page checks its module code (`src/lib/modules.ts`).
- `npm run build` passes; the page loads at phone width (16 px gutter, no horizontal scroll on the page body, tables scroll in their own container).
- A short note in the PR says which `04` section was implemented and what remains open.

## 9. First prompt for the team

Paste this into Claude Code from the project root (`D:\fligh-forwarding-system\freight-forwarding`):

```
Read these files first, in order: 07-development-handoff.md, 04-reference-field-inventory.md (sections "Sales" and "Create forms"), 05-irresolvable-items.md, and 06-human-review-checklist.md.

Task: Phase 1, Sales module. Create the new route src/app/(app)/sales with these pages and nothing else for now:
1. Call Sheet (list with the filters in 04 "Sales", plus the Create form fields in "Create forms" > Sales Call Sheet).
2. Sales Lead (list with the Date Range two-dropdown filter, plus the Lead form).
3. Client Request List (read-only list, columns from 04).
4. Rate Charges / Tariff Sheet (list, plus the Rate Charges form).
5. Sales Budget (list, plus the Sales Budget form).
6. Shipments List-Sales (list with the filters in 04; read-only).

Rules:
- Reuse the existing patterns in src/app/(app)/masters and src/app/(app)/customer-service. Do not write a new list component if one already exists.
- Add SALES to the nav using src/lib/modules.ts, and check module permissions the same way the other modules do.
- Use fields and labels exactly as listed in 04. Mark any field in 04 that says "not confirmed" with a TODO comment and do not invent it.
- Required fields (marked * in 04) must be validated on the server action.
- Do not add any reference-app credentials, subscription keys, or personal data to code, seeds, or fixtures.
- Do not change existing modules.

Deliverables:
- The six pages, with server actions in actions.ts where a form saves.
- A Prisma model only if a table is missing; list any new model in your summary. Create a migration; do not edit old migrations.
- npm run build passes. Report the output.
- A PR description that lists the 04 sections implemented and the TODOs left.

Start by listing the files you will create and the existing components you will reuse, and wait for my OK before writing code.
```

## 10. Hand-off notes

- The reference walkthrough was done from one standard-user login. Anything marked "not visible for this user" (Accounts, Settings, Administrator) was never seen directly.
- The reference app's Create forms were read and cancelled, not submitted. Required markers and default values are as shown on screen.
- Some reference reports showed no data, or stayed on a spinner. Those are listed in `05` and `06` and should not be built from guesses.
