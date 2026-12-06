import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { resolveDateRange } from "@/lib/filters/dateRange";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { MasterListClient } from "@/components/masters/MasterListClient";
import type { ColumnDef, FieldDef } from "@/lib/masters/registry";
import type { MasterRow } from "@/lib/masters/data";
import { createCallSheet, updateCallSheet, deleteCallSheet } from "../actions";

// 04 "Sales" > Call Sheet list filter values (Status dropdown).
const CALL_SHEET_STATUS_OPTIONS = ["Active", "Booked", "Cancelled", "In Progress", "Prospect", "Call Planned"];

export default async function CallSheetPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const { from, to, preset } = resolveDateRange(param(sp, "datePreset"), param(sp, "from"), param(sp, "to"));
  const salesPersonId = param(sp, "salesPersonId");
  const clientOrgId = param(sp, "clientOrgId");
  const activity = param(sp, "activity");
  const createdById = param(sp, "createdById");
  const status = param(sp, "status");

  const [users, organizations, rows] = await Promise.all([
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.salesCallSheet.findMany({
      where: {
        companyId: session.companyId,
        callDate: { gte: from, lte: to },
        ...(salesPersonId ? { salesPersonId } : {}),
        ...(clientOrgId ? { clientOrgId } : {}),
        ...(activity ? { activity: { contains: activity, mode: "insensitive" } } : {}),
        ...(createdById ? { createdById } : {}),
        ...(status ? { status } : {}),
      },
      include: { salesPerson: true, clientOrg: true },
      orderBy: { callDate: "desc" },
    }),
  ]);

  const filterFields: FilterFieldDef[] = [
    { type: "select", name: "salesPersonId", label: "Salesperson", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "clientOrgId", label: "Client", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    // TODO(04): "Call Activity" is listed as a filter but no "Sales Call
    // Activity" master table exists yet in the clone (Phase 4 masters
    // gap-fill) — free-text contains-match in place of a lookup dropdown.
    { type: "text", name: "activity", label: "Call Activity" },
    { type: "select", name: "createdById", label: "Created User", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "select", name: "status", label: "Status", options: CALL_SHEET_STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
  ];

  const fields: FieldDef[] = [
    { name: "salesPersonId", label: "Sales Person", type: "select", required: true, options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    // TODO(04/05 S-1): Activity is a required lookup in the reference form;
    // no Sales Call Activity master exists yet, so this is free text.
    { name: "activity", label: "Activity", type: "text", required: true },
    { name: "salesPersonRemarks", label: "Sales Person Remarks", type: "text", required: true },
    { name: "clientOrgId", label: "Client", type: "select", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    { name: "territoryArea", label: "Territory / Area", type: "text" },
    { name: "clientCategoryPotential", label: "Client Category / Potential", type: "text" },
    { name: "clientProfileBusiness", label: "Client Profile / Business", type: "text" },
    { name: "latitude", label: "Latitude", type: "decimal" },
    { name: "longitude", label: "Longitude", type: "decimal" },
    { name: "callDate", label: "Call Date", type: "date" },
    { name: "contactName", label: "Contact Name", type: "text" },
    { name: "contactNo", label: "Contact No", type: "text" },
    { name: "address", label: "Address", type: "text" },
    { name: "emailTo", label: "Email To", type: "text" },
    { name: "emailCc", label: "Email Cc", type: "text" },
    { name: "services", label: "Services (comma-separated)", type: "text" },
    // TODO(04): "Plan type" dropdown option list is not given.
    { name: "planType", label: "Plan type", type: "text" },
    { name: "status", label: "Status", type: "select", options: CALL_SHEET_STATUS_OPTIONS.map((s) => ({ value: s, label: s })) },
    // TODO(04): "Grade" field type/options are not given.
    { name: "grade", label: "Grade", type: "text" },
    { name: "followup", label: "Followup", type: "checkbox" },
  ];

  // TODO(05 S-1): result-grid columns for Call Sheet are not confirmed in
  // 04 (the reference list had no rows at default filters). Reduced to the
  // confirmed create-form field names pending confirmation.
  const columns: ColumnDef[] = [
    { key: "salesPerson", label: "Sales Person" },
    { key: "activity", label: "Activity" },
    { key: "client", label: "Client" },
    { key: "status", label: "Status" },
    { key: "callDate", label: "Call Date" },
    { key: "followup", label: "Followup" },
  ];

  const tableRows: MasterRow[] = rows.map((r) => ({
    id: r.id,
    salesPerson: r.salesPerson.displayName,
    activity: r.activity,
    client: r.clientOrg?.name ?? "—",
    status: r.status,
    callDate: r.callDate.toISOString().slice(0, 10),
    followup: r.followup ? "Yes" : "No",
  }));

  const recordValues: Record<string, Record<string, unknown>> = {};
  for (const r of rows) {
    recordValues[r.id] = {
      salesPersonId: r.salesPersonId,
      activity: r.activity,
      salesPersonRemarks: r.salesPersonRemarks,
      clientOrgId: r.clientOrgId ?? "",
      territoryArea: r.territoryArea ?? "",
      clientCategoryPotential: r.clientCategoryPotential ?? "",
      clientProfileBusiness: r.clientProfileBusiness ?? "",
      latitude: r.latitude?.toString() ?? "",
      longitude: r.longitude?.toString() ?? "",
      callDate: r.callDate.toISOString().slice(0, 10),
      contactName: r.contactName ?? "",
      contactNo: r.contactNo ?? "",
      address: r.address ?? "",
      emailTo: r.emailTo ?? "",
      emailCc: r.emailCc ?? "",
      services: r.services.join(", "),
      planType: r.planType ?? "",
      status: r.status,
      grade: r.grade ?? "",
      followup: r.followup,
    };
  }

  return (
    <div>
      <FilterPanel
        dateLabel="Date Range"
        fields={filterFields}
        values={{
          datePreset: preset,
          from: param(sp, "from"),
          to: param(sp, "to"),
          salesPersonId,
          clientOrgId,
          activity,
          createdById,
          status,
        }}
      />
      <MasterListClient
        label="Call Sheet"
        pluralLabel="Call Sheet"
        columns={columns}
        rows={tableRows}
        fields={fields}
        recordValues={recordValues}
        createAction={createCallSheet}
        updateAction={updateCallSheet}
        deleteAction={deleteCallSheet}
        canCreate={hasPermission(session, "SALES", "create")}
        canEdit={hasPermission(session, "SALES", "edit")}
        canDelete={hasPermission(session, "SALES", "delete")}
      />
    </div>
  );
}
