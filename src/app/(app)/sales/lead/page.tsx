import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { MasterListClient } from "@/components/masters/MasterListClient";
import type { ColumnDef, FieldDef } from "@/lib/masters/registry";
import type { MasterRow } from "@/lib/masters/data";
import {
  LEAD_DATE_TYPES,
  LEAD_DATE_TYPE_LABELS,
  DEFAULT_LEAD_DATE_TYPE,
  LEAD_PERIODS,
  LEAD_PERIOD_LABELS,
  resolveLeadPeriod,
  type LeadDateType,
} from "@/lib/sales/leadPeriod";
import { createLead, updateLead, deleteLead } from "../actions";
import type { Prisma } from "@/generated/prisma/client";

// Confirmed two-list picker values (04, Lead > Services).
const LEAD_SERVICE_OPTIONS = [
  "AIR EXPORT",
  "AIR IMPORT",
  "LCL EXPORT",
  "LCL IMPORT",
  "SEA EXPORT FULL CONTAINER LOAD",
  "SEA IMPORT FULL CONTAINER LOAD",
  "TRANSPORTATION",
];

// 04 "Sales" > Lead list filter: Color (All, Green, Red, Yellow).
const LEAD_COLOR_OPTIONS = ["Green", "Red", "Yellow"];

export default async function SalesLeadPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const dateType = (LEAD_DATE_TYPES as readonly string[]).includes(param(sp, "dateType") ?? "")
    ? (param(sp, "dateType") as LeadDateType)
    : DEFAULT_LEAD_DATE_TYPE;
  const { from, to, period } = resolveLeadPeriod(param(sp, "period"), param(sp, "from"), param(sp, "to"));
  const services = param(sp, "services");
  const salespersonEmail = param(sp, "salespersonEmail");
  const status = param(sp, "status");
  const clientName = param(sp, "clientName");
  const countryId = param(sp, "countryId");
  const address = param(sp, "address");
  const color = param(sp, "color");

  const dateColumn = dateType === "CREATED" ? "createdAt" : dateType === "UPDATED" ? "updatedAt" : "followupDate";

  const countries = await prisma.country.findMany({ orderBy: { name: "asc" } });

  const where: Prisma.SalesLeadWhereInput = {
    companyId: session.companyId,
    ...(from && to ? { [dateColumn]: { gte: from, lte: to } } : {}),
    ...(services ? { services: { has: services } } : {}),
    // 04 marks this filter "value required" in the reference app; left
    // optional here so the list isn't forced to always scope by salesperson.
    ...(salespersonEmail ? { salespersonEmail: { contains: salespersonEmail, mode: "insensitive" } } : {}),
    ...(status ? { status: { equals: status, mode: "insensitive" } } : {}),
    ...(clientName ? { clientName: { contains: clientName, mode: "insensitive" } } : {}),
    ...(countryId ? { countryId } : {}),
    ...(address ? { address: { contains: address, mode: "insensitive" } } : {}),
    ...(color ? { color } : {}),
  };

  const rows = await prisma.salesLead.findMany({ where, orderBy: { followupDate: "desc" } });

  const filterFields: FilterFieldDef[] = [
    {
      type: "select",
      name: "dateType",
      label: "Date Range",
      options: LEAD_DATE_TYPES.map((d) => ({ value: d, label: LEAD_DATE_TYPE_LABELS[d] })),
    },
    {
      type: "select",
      name: "period",
      label: "Period",
      options: LEAD_PERIODS.map((p) => ({ value: p, label: LEAD_PERIOD_LABELS[p] })),
    },
    { type: "text", name: "from", label: "From Date (if Custom Range)" },
    { type: "text", name: "to", label: "To Date (if Custom Range)" },
    { type: "select", name: "services", label: "Services", options: LEAD_SERVICE_OPTIONS.map((s) => ({ value: s, label: s })) },
    { type: "text", name: "salespersonEmail", label: "Salesperson Email" },
    { type: "text", name: "status", label: "Status" },
    { type: "text", name: "clientName", label: "Client" },
    { type: "select", name: "countryId", label: "Country", options: countries.map((c) => ({ value: c.id, label: c.name })) },
    { type: "text", name: "address", label: "Address" },
    { type: "select", name: "color", label: "Color", options: LEAD_COLOR_OPTIONS.map((c) => ({ value: c, label: c })) },
  ];

  const countryOptions = countries.map((c) => ({ value: c.id, label: c.name }));

  const fields: FieldDef[] = [
    // "Create Client" in the reference form opens a separate client-creation
    // sub-flow (out of scope for Phase 1); captured as plain text here.
    { name: "clientName", label: "Client", type: "text", required: true },
    { name: "emailTo", label: "Email To", type: "text", required: true },
    { name: "salespersonEmail", label: "Salesperson Email ID", type: "text", required: true },
    { name: "address", label: "Address", type: "text" },
    { name: "emailCc", label: "Email CC", type: "text" },
    { name: "website", label: "Website", type: "text" },
    { name: "contactNo", label: "Contact No", type: "text" },
    // TODO(04): full Status option list is not enumerated; only the default
    // ("Enquiry") is confirmed.
    { name: "status", label: "Status", type: "text" },
    { name: "followupDate", label: "Followup Date", type: "date", required: true },
    { name: "remarks", label: "Remarks", type: "text" },
    { name: "services", label: "Services (comma-separated)", type: "text", required: true },
    { name: "countryId", label: "Country", type: "select", options: countryOptions },
    { name: "contactPersonName", label: "Contact Person Name", type: "text" },
    // TODO(04): "Action" field type/options are not given.
    { name: "action", label: "Action", type: "text" },
  ];

  // TODO(05 S-1): result-grid columns for Lead are not confirmed in 04 (the
  // reference list had no rows at default filters). Reduced to the
  // confirmed create-form field names pending confirmation.
  const columns: ColumnDef[] = [
    { key: "clientName", label: "Client" },
    { key: "emailTo", label: "Email To" },
    { key: "salespersonEmail", label: "Salesperson Email" },
    { key: "status", label: "Status" },
    { key: "followupDate", label: "Followup Date" },
    { key: "services", label: "Services" },
  ];

  const tableRows: MasterRow[] = rows.map((r) => ({
    id: r.id,
    clientName: r.clientName,
    emailTo: r.emailTo,
    salespersonEmail: r.salespersonEmail,
    status: r.status,
    followupDate: r.followupDate.toISOString().slice(0, 10),
    services: r.services.join(", "),
  }));

  const recordValues: Record<string, Record<string, unknown>> = {};
  for (const r of rows) {
    recordValues[r.id] = {
      clientName: r.clientName,
      emailTo: r.emailTo,
      salespersonEmail: r.salespersonEmail,
      address: r.address ?? "",
      emailCc: r.emailCc ?? "",
      website: r.website ?? "",
      contactNo: r.contactNo ?? "",
      status: r.status,
      followupDate: r.followupDate.toISOString().slice(0, 10),
      remarks: r.remarks ?? "",
      services: r.services.join(", "),
      countryId: r.countryId ?? "",
      contactPersonName: r.contactPersonName ?? "",
      action: r.action ?? "",
    };
  }

  return (
    <div>
      <FilterPanel
        showDateRange={false}
        fields={filterFields}
        values={{
          dateType,
          period,
          from: param(sp, "from"),
          to: param(sp, "to"),
          services,
          salespersonEmail,
          status,
          clientName,
          countryId,
          address,
          color,
        }}
      />
      <MasterListClient
        label="Lead"
        pluralLabel="Leads"
        columns={columns}
        rows={tableRows}
        fields={fields}
        recordValues={recordValues}
        createAction={createLead}
        updateAction={updateLead}
        deleteAction={deleteLead}
        canCreate={hasPermission(session, "SALES", "create")}
        canEdit={hasPermission(session, "SALES", "edit")}
        canDelete={hasPermission(session, "SALES", "delete")}
      />
    </div>
  );
}
