import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { MasterListClient } from "@/components/masters/MasterListClient";
import type { ColumnDef, FieldDef } from "@/lib/masters/registry";
import type { MasterRow } from "@/lib/masters/data";
import { createRateCharge, updateRateCharge, deleteRateCharge } from "../actions";

const SALE_COST_OPTIONS = ["Sale", "Cost"];
const PREPAID_COLLECT_OPTIONS = ["Prepaid", "Collect"];
const DR_CR_OPTIONS = ["Dr", "Cr"];

export default async function RateChargesPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const ownerOrgId = param(sp, "ownerOrgId");
  const clientOrgId = param(sp, "clientOrgId");

  const [organizations, chargeMasters, currencies, locations] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.chargeMaster.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
    prisma.location.findMany({ orderBy: { code: "asc" } }),
  ]);

  const orgOptionsWithAll = [{ value: "ALL", label: "All" }, ...organizations.map((o) => ({ value: o.id, label: o.name }))];
  const orgLabel = (id: string) => (id === "ALL" ? "All" : organizations.find((o) => o.id === id)?.name ?? id);
  const portOptionsWithAll = [{ value: "ALL", label: "All" }, ...locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` }))];
  const portLabel = (id: string) => (id === "ALL" ? "All" : (() => {
    const l = locations.find((loc) => loc.id === id);
    return l ? `${l.code} — ${l.name}` : id;
  })());

  const rows = await prisma.rateCharge.findMany({
    where: {
      companyId: session.companyId,
      ...(ownerOrgId ? { ownerOrgId } : {}),
      ...(clientOrgId ? { clientOrgId } : {}),
    },
    include: { chargeDescription: true, currency: true },
    orderBy: { createdAt: "desc" },
  });

  // 04 "Sales" > Rate Charges (Tariff Sheet): "list with Owner and Client
  // filter chips". No date range on this screen.
  const filterFields: FilterFieldDef[] = [
    { type: "select", name: "ownerOrgId", label: "Owner", options: orgOptionsWithAll },
    { type: "select", name: "clientOrgId", label: "Client", options: orgOptionsWithAll },
  ];

  const fields: FieldDef[] = [
    // TODO(04): full option list beyond the given default is not confirmed.
    { name: "rateType", label: "Rate Type", type: "text" },
    { name: "saleCost", label: "Sale / Cost", type: "select", required: true, options: SALE_COST_OPTIONS.map((v) => ({ value: v, label: v })) },
    { name: "ownerOrgId", label: "Owner", type: "select", required: true, options: orgOptionsWithAll },
    { name: "clientOrgId", label: "Client", type: "select", required: true, options: orgOptionsWithAll },
    { name: "carrierOrgId", label: "Carrier", type: "select", required: true, options: orgOptionsWithAll },
    // TODO(04): full option list beyond the given default is not confirmed.
    { name: "tariffMode", label: "Tariff Mode", type: "text", required: true },
    // TODO(04): full option list beyond the given default is not confirmed.
    { name: "ofdType", label: "OFD Type", type: "text", required: true },
    { name: "chargeDescriptionId", label: "Charge Description", type: "select", required: true, options: chargeMasters.map((c) => ({ value: c.id, label: c.name })) },
    // TODO(04): the "Rate (default All)" lookup target is not confirmed.
    { name: "rate", label: "Rate", type: "text" },
    { name: "origin", label: "Origin", type: "text" },
    { name: "destination", label: "Destination", type: "select", required: true, options: portOptionsWithAll },
    { name: "routingPort", label: "Routing Port", type: "text" },
    { name: "transhipmentPort", label: "Transhipment Port", type: "text" },
    { name: "currencyId", label: "Currency", type: "select", required: true, options: currencies.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` })) },
    { name: "prepaidCollect", label: "Prepaid / Collect", type: "select", required: true, options: PREPAID_COLLECT_OPTIONS.map((v) => ({ value: v, label: v })) },
    { name: "currencyRate", label: "Currency Rate", type: "decimal" },
    { name: "quantity", label: "Quantity", type: "decimal" },
    { name: "quantityAmount", label: "Quantity Amount", type: "decimal" },
    { name: "currencyAmount", label: "Currency Amount", type: "decimal" },
    { name: "localAmount", label: "Local Amount", type: "decimal" },
    { name: "drCr", label: "Dr / Cr", type: "select", options: DR_CR_OPTIONS.map((v) => ({ value: v, label: v })) },
    { name: "minimum", label: "Minimum", type: "decimal" },
  ];

  // TODO(04/05 S-1): 04 notes the Create form's field list was cut off
  // ("further fields below") and the result-grid columns are not confirmed
  // (no rows at default filters in the reference app). Reduced to the
  // confirmed fields captured before the cutoff.
  const columns: ColumnDef[] = [
    { key: "saleCost", label: "Sale / Cost" },
    { key: "owner", label: "Owner" },
    { key: "client", label: "Client" },
    { key: "carrier", label: "Carrier" },
    { key: "chargeDescription", label: "Charge Description" },
    { key: "currency", label: "Currency" },
    { key: "destination", label: "Destination" },
  ];

  const tableRows: MasterRow[] = rows.map((r) => ({
    id: r.id,
    saleCost: r.saleCost,
    owner: orgLabel(r.ownerOrgId),
    client: orgLabel(r.clientOrgId),
    carrier: orgLabel(r.carrierOrgId),
    chargeDescription: r.chargeDescription.name,
    currency: r.currency.code,
    destination: portLabel(r.destination),
  }));

  const recordValues: Record<string, Record<string, unknown>> = {};
  for (const r of rows) {
    recordValues[r.id] = {
      rateType: r.rateType,
      saleCost: r.saleCost,
      ownerOrgId: r.ownerOrgId,
      clientOrgId: r.clientOrgId,
      carrierOrgId: r.carrierOrgId,
      tariffMode: r.tariffMode,
      ofdType: r.ofdType,
      chargeDescriptionId: r.chargeDescriptionId,
      rate: r.rate ?? "",
      origin: r.origin ?? "",
      destination: r.destination,
      routingPort: r.routingPort ?? "",
      transhipmentPort: r.transhipmentPort ?? "",
      currencyId: r.currencyId,
      prepaidCollect: r.prepaidCollect,
      currencyRate: r.currencyRate?.toString() ?? "",
      quantity: r.quantity?.toString() ?? "",
      quantityAmount: r.quantityAmount?.toString() ?? "",
      currencyAmount: r.currencyAmount?.toString() ?? "",
      localAmount: r.localAmount?.toString() ?? "",
      drCr: r.drCr,
      minimum: r.minimum?.toString() ?? "",
    };
  }

  return (
    <div>
      <FilterPanel showDateRange={false} fields={filterFields} values={{ ownerOrgId, clientOrgId }} />
      <MasterListClient
        label="Rate Charge"
        pluralLabel="Rate Charges"
        columns={columns}
        rows={tableRows}
        fields={fields}
        recordValues={recordValues}
        createAction={createRateCharge}
        updateAction={updateRateCharge}
        deleteAction={deleteRateCharge}
        canCreate={hasPermission(session, "SALES", "create")}
        canEdit={hasPermission(session, "SALES", "edit")}
        canDelete={hasPermission(session, "SALES", "delete")}
      />
    </div>
  );
}
