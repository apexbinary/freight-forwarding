# Fresa Clone — Knowledge Status Report

Companion summary to `01-fresa-analysis-notes.md` (the full detailed analysis). This file is the short version: what we know, and what's still open.

---

## What we know

### Product & architecture
- Full lifecycle: Lead → Enquiry → Quotation → Shipment (House B/L) → Job (Master B/L) → Operations → Documentation/EDI → Costing → Accounts → Tracking → Dashboards.
- Built on Oracle APEX/ORDS; generic, reusable UI patterns everywhere (list+filter+grid, tabbed detail+sidebar, modal dialogs, step-wizards).
- Multi-tenant: company → branch → modules → roles, with module access literally assigned via a dual-listbox on Employee records.

### Data model
- One shared `BLM` row carries Enquiry→Shipment→Job forward (same `BLM_ID`, progressively filled status columns); confirmed end-to-end.
- Quotation and Accounts vouchers each fork their own row/key (`BLM_ID` / `JVN_ID`), linked back only by reference numbers, not foreign keys.
- Organization is its own master (`ORG_ID`), referenced *by* bookings rather than forking from them.
- Full status enums captured for Enquiry, Quotation, Shipment/B-L, Job/Operational, Voucher, and Lead (15-state pipeline).
- Child-table architecture: parties, dimensions, containers, charges, exchange rates, routing, customs, generic social/history — all keyed off the one booking row.

### Masters
- All 37 Masters individually classified into 4 tiers: modal-edit / inline-grid / full-tabbed-page (Organization only) / read-only-utility.
- Major find: **Airport, Seaport, Landport, and Ports are one unified table** with a type column, not four separate tables.

### Generic engines
- Report engine: one page + numbered templates, reused everywhere.
- Social/history sidebar: polymorphic by `(table_name, table_id)`, not hardcoded per entity.
- Voucher engine: one table, type-conditional field set (Invoice/Receipt/Payment/etc.).
- Report-switcher dashboard: one filter panel + N report buttons, seen 5+ times across modules.
- Step-wizard shell: reused for Create Voucher, bulk uploads, and the AI analyzer screens.

### Rate / pricing architecture
- 4 confirmed rate-card variants (Online Tariff Master, Charge Template, Organization Standard Charges, Rate Charges) all feeding the same "Get Quote / Get Charges" pull-in mechanism.

### Workflow details
- Credit-limit gating shared between Enquiry and voucher creation.
- Voucher Correction Password as a distinct authorization gate separate from role permissions.
- Split / Merge / Detach container reassignment between shipments.
- Copy behavior differs by document richness (Shipment lets you adjust quantities; Voucher is a straight clone).
- Full AR/AP open-item matching tool ("Get OS / Charges").
- Attachment lifecycle metadata (issue/expiry/sent/received dates, immutable-once-saved, link-or-file).

### AI features
- 3 distinct upload shapes: single-file with provider choice, fixed-2-slot document comparison, N-file comparison.
- Confirmed multi-LLM-provider support (ChatGPT and Gemini selectable per upload).

### Deliberately not obtained
- Exact EDI wire syntax — structurally blocked (the session's own permission classifier denies the "Generate" click even with explicit approval).
- Report Master admin screen contents — role-gated, empty for this user.

---

## What we still want to know

### Biggest real gap — Settings & Administrator modules
Never visible at all from this standard-user login (only proven to exist via the Employee "Role's" dual-listbox). This is where company/branch setup, numbering sequences, financial-period and tax configuration, and role/permission definitions themselves would live. Closing this needs an admin login — there's no other way to reach it.

### Business-rule depth behind UI triggers we only saw the surface of
- Exact Prorate algorithm (how job costs split across sub-shipments).
- Exact Storage/Detention charge calculation against the Storage Slab Master's tiers.
- Exact credit-limit / due-days threshold logic.
- Where the system's base/master exchange rates actually get set (Organization's own Ex.Rate tab was empty).
- Confirmation (not just inference) of how the Lead RAG-color is computed.

### Lower-priority, narrower unknowns
- Actual rendered PDF layout/branding (the *mechanism* is known — page 3002 + `RPM_ID` — but never saw a real printed document).
- File-type/size limits on attachments (only visible in the native OS file picker, which was avoided to prevent a real upload).

---

**Bottom line:** the core app is understood well enough to build the MVP. The only gap worth actively pursuing further is admin access — everything else left is either structurally blocked or low-value to chase.
