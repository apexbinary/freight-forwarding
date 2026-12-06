import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { MasterListClient } from "@/components/masters/MasterListClient";
import type { ColumnDef, FieldDef } from "@/lib/masters/registry";
import type { MasterRow } from "@/lib/masters/data";
import { createSalesBudget, updateSalesBudget, deleteSalesBudget } from "../actions";

const DEPARTMENT_OPTIONS = [
  "AIR_EXPORT",
  "AIR_IMPORT",
  "LCL_EXPORT",
  "LCL_IMPORT",
  "SEA_EXPORT_FCL",
  "SEA_IMPORT_FCL",
  "TRANSPORTATION",
];

// 04 "Sales" > Sales Budget List: "search and Rows; no data shown" — no
// distinct filter panel, just the generic search box.
export default async function SalesBudgetPage() {
  const session = await getSession();
  if (!session) return null;

  const [users, regions, locations, organizations, rows] = await Promise.all([
    prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } }),
    prisma.region.findMany({ orderBy: { name: "asc" } }),
    prisma.location.findMany({ orderBy: { code: "asc" } }),
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.salesBudget.findMany({
      where: { companyId: session.companyId },
      include: { salesman: true, carrierOrg: true, clientOrg: true },
      orderBy: { date: "desc" },
    }),
  ]);

  const fields: FieldDef[] = [
    { name: "salesmanId", label: "Salesman", type: "select", required: true, options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { name: "date", label: "Date", type: "date", required: true },
    // TODO(04): full option list beyond the given default is not confirmed.
    { name: "frequency", label: "Frequency", type: "text", required: true },
    { name: "department", label: "Department", type: "select", options: DEPARTMENT_OPTIONS.map((d) => ({ value: d, label: d.replaceAll("_", " ") })) },
    { name: "regionId", label: "Region", type: "select", options: regions.map((r) => ({ value: r.id, label: r.name })) },
    { name: "porId", label: "Port of Receipt", type: "select", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { name: "pofId", label: "Port of Final Destination", type: "select", options: locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` })) },
    { name: "carrierOrgId", label: "Carrier", type: "select", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    { name: "clientOrgId", label: "Client", type: "select", options: organizations.map((o) => ({ value: o.id, label: o.name })) },
    { name: "noOfShipment", label: "No Of Shipment", type: "number" },
    { name: "noOf20", label: "No of 20", type: "number" },
    { name: "noOf40", label: "No of 40", type: "number" },
    { name: "noOfTeu", label: "No of TEU", type: "number" },
    { name: "volume", label: "Volume", type: "decimal" },
    { name: "weight", label: "Weight", type: "decimal" },
    { name: "saleLocalAmount", label: "Sale Local Amount", type: "decimal" },
    { name: "costLocalAmount", label: "Cost Local Amount", type: "decimal" },
    { name: "gpLocalAmount", label: "GP Local Amount", type: "decimal" },
    { name: "saleUsdAmount", label: "Sale USD Amount", type: "decimal" },
    { name: "costUsdAmount", label: "Cost USD Amount", type: "decimal" },
    { name: "gpUsdAmount", label: "GP USD Amount", type: "decimal" },
    { name: "remarks", label: "Remarks", type: "text" },
  ];

  // TODO(05, "Empty items"): result-grid columns for Sales Budget are not
  // confirmed in 04 (the reference list never showed data). Reduced to the
  // confirmed create-form field names pending confirmation.
  const columns: ColumnDef[] = [
    { key: "salesman", label: "Salesman" },
    { key: "date", label: "Date" },
    { key: "frequency", label: "Frequency" },
    { key: "department", label: "Department" },
    { key: "client", label: "Client" },
    { key: "carrier", label: "Carrier" },
  ];

  const tableRows: MasterRow[] = rows.map((r) => ({
    id: r.id,
    salesman: r.salesman.displayName,
    date: r.date.toISOString().slice(0, 10),
    frequency: r.frequency,
    department: r.department ? r.department.replaceAll("_", " ") : "—",
    client: r.clientOrg?.name ?? "—",
    carrier: r.carrierOrg?.name ?? "—",
  }));

  const recordValues: Record<string, Record<string, unknown>> = {};
  for (const r of rows) {
    recordValues[r.id] = {
      salesmanId: r.salesmanId,
      date: r.date.toISOString().slice(0, 10),
      frequency: r.frequency,
      department: r.department ?? "",
      regionId: r.regionId ?? "",
      porId: r.porId ?? "",
      pofId: r.pofId ?? "",
      carrierOrgId: r.carrierOrgId ?? "",
      clientOrgId: r.clientOrgId ?? "",
      noOfShipment: r.noOfShipment ?? "",
      noOf20: r.noOf20 ?? "",
      noOf40: r.noOf40 ?? "",
      noOfTeu: r.noOfTeu ?? "",
      volume: r.volume?.toString() ?? "",
      weight: r.weight?.toString() ?? "",
      saleLocalAmount: r.saleLocalAmount?.toString() ?? "",
      costLocalAmount: r.costLocalAmount?.toString() ?? "",
      gpLocalAmount: r.gpLocalAmount?.toString() ?? "",
      saleUsdAmount: r.saleUsdAmount?.toString() ?? "",
      costUsdAmount: r.costUsdAmount?.toString() ?? "",
      gpUsdAmount: r.gpUsdAmount?.toString() ?? "",
      remarks: r.remarks ?? "",
    };
  }

  return (
    <MasterListClient
      label="Sales Budget"
      pluralLabel="Sales Budget"
      columns={columns}
      rows={tableRows}
      fields={fields}
      recordValues={recordValues}
      createAction={createSalesBudget}
      updateAction={updateSalesBudget}
      deleteAction={deleteSalesBudget}
      canCreate={hasPermission(session, "SALES", "create")}
      canEdit={hasPermission(session, "SALES", "edit")}
      canDelete={hasPermission(session, "SALES", "delete")}
    />
  );
}
