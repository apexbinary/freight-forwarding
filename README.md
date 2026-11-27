# Freight Forwarding ERP

A clone of a freight-forwarding / logistics ERP (reverse-engineered from an Oracle APEX reference app — see `01-fresa-analysis-notes.md` for the full analysis), built with Next.js, Prisma, and PostgreSQL.

## Stack

- Next.js 16 (App Router, Turbopack, Tailwind v4)
- PostgreSQL via Docker Compose, Prisma 7 (TS client generator + `@prisma/adapter-pg`)
- Custom cookie-session auth (bcrypt + session table, single active session per user)

## Modules

- **Masters** — Organizations, Locations (ports/airports), Currencies, Container Types, Commodities, Charge Master, Vessels, Voyages
- **Customer Service / Documentation / Quotations** — Enquiry → Quotation → Shipment → Job on one shared booking record, matching the source app's data model
- **Operations** — container activity log (loading/unloading/receipt/delivery), track-trace, operational status
- **Accounts** — Sales/Purchase Invoices, Receipts/Payments, AR/AP open-item matching, Job cost prorate
- **Management** — dashboard (funnel, GP, TEU, top customers)

## Getting started

```bash
docker compose up -d        # Postgres on host port 5433
npm install
npx prisma migrate dev
npx prisma db seed          # creates demo company + admin/admin123
npm run dev
```

Open http://localhost:3000 and log in with `admin` / `admin123`.
