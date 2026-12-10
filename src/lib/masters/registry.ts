import { prisma } from "@/lib/prisma";

export type FieldType = "text" | "number" | "decimal" | "date" | "select" | "checkbox";

export type FieldOption = { value: string; label: string };

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: FieldOption[];
};

export type ColumnDef = { key: string; label: string };

export type MasterDef = {
  key: string;
  label: string;
  pluralLabel: string;
  companyScoped: boolean;
  columns: ColumnDef[];
  buildFields: (companyId: string | null) => Promise<FieldDef[]>;
  delegate: unknown; // actual Prisma delegate; cast to a narrow shape at call sites
  moduleCode?: string; // permission-check module; defaults to "MASTERS"
};

const STATUS_OPTIONS: FieldOption[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INVALID", label: "Invalid" },
  { value: "BLOCK", label: "Block" },
];

async function countryOptions(): Promise<FieldOption[]> {
  const rows = await prisma.country.findMany({ orderBy: { name: "asc" } });
  return rows.map((c) => ({ value: c.id, label: `${c.name} (${c.iso2})` }));
}

async function cityOptions(countryId?: string): Promise<FieldOption[]> {
  const rows = await prisma.city.findMany({
    where: countryId ? { countryId } : undefined,
    orderBy: { name: "asc" },
  });
  return rows.map((c) => ({ value: c.id, label: c.name }));
}

async function currencyOptions(): Promise<FieldOption[]> {
  const rows = await prisma.currency.findMany({ orderBy: { code: "asc" } });
  return rows.map((c) => ({ value: c.id, label: `${c.code} — ${c.name}` }));
}

async function locationOptions(): Promise<FieldOption[]> {
  const rows = await prisma.location.findMany({ orderBy: { code: "asc" } });
  return rows.map((l) => ({ value: l.id, label: `${l.code} — ${l.name} (${l.type})` }));
}

async function vesselOptions(companyId: string | null): Promise<FieldOption[]> {
  const rows = await prisma.vessel.findMany({
    where: companyId ? { companyId } : undefined,
    orderBy: { name: "asc" },
  });
  return rows.map((v) => ({ value: v.id, label: v.name }));
}

async function regionOptions(): Promise<FieldOption[]> {
  const rows = await prisma.region.findMany({ orderBy: { name: "asc" } });
  return rows.map((r) => ({ value: r.id, label: r.name }));
}

async function zoneOptions(): Promise<FieldOption[]> {
  const rows = await prisma.zone.findMany({ orderBy: { name: "asc" } });
  return rows.map((z) => ({ value: z.id, label: z.name }));
}

async function containerTypeOptions(): Promise<FieldOption[]> {
  const rows = await prisma.containerType.findMany({ orderBy: { isoCode: "asc" } });
  return rows.map((c) => ({ value: c.id, label: `${c.isoCode} — ${c.name}` }));
}

async function clauseOptions(companyId: string | null): Promise<FieldOption[]> {
  const rows = await prisma.clauseMaster.findMany({
    where: companyId ? { companyId } : undefined,
    orderBy: { name: "asc" },
  });
  return rows.map((c) => ({ value: c.id, label: c.name }));
}

async function chargeMasterOptions(companyId: string | null): Promise<FieldOption[]> {
  const rows = await prisma.chargeMaster.findMany({
    where: companyId ? { companyId } : undefined,
    orderBy: { name: "asc" },
  });
  return rows.map((c) => ({ value: c.id, label: c.name }));
}

async function activityOptions(companyId: string | null): Promise<FieldOption[]> {
  const rows = await prisma.activityMaster.findMany({
    where: companyId ? { companyId } : undefined,
    orderBy: { name: "asc" },
  });
  return rows.map((a) => ({ value: a.id, label: a.name }));
}

async function carrierOrgOptions(companyId: string | null): Promise<FieldOption[]> {
  const rows = await prisma.organization.findMany({
    where: { ...(companyId ? { companyId } : {}), categories: { some: { category: "CARRIER" } } },
    orderBy: { name: "asc" },
  });
  return rows.map((o) => ({ value: o.id, label: o.name }));
}

async function branchOptions(companyId: string | null): Promise<FieldOption[]> {
  const rows = await prisma.branch.findMany({
    where: companyId ? { companyId } : undefined,
    orderBy: { name: "asc" },
  });
  return rows.map((b) => ({ value: b.id, label: b.name }));
}

async function organizationOptions(companyId: string | null): Promise<FieldOption[]> {
  const rows = await prisma.organization.findMany({
    where: companyId ? { companyId } : undefined,
    orderBy: { name: "asc" },
  });
  return rows.map((o) => ({ value: o.id, label: o.name }));
}

const DEPARTMENT_OPTIONS: FieldOption[] = [
  "AIR_EXPORT",
  "AIR_IMPORT",
  "LCL_EXPORT",
  "LCL_IMPORT",
  "SEA_EXPORT_FCL",
  "SEA_IMPORT_FCL",
  "TRANSPORTATION",
].map((d) => ({ value: d, label: d.replaceAll("_", " ") }));

export const MASTER_REGISTRY: Record<string, MasterDef> = {
  countries: {
    key: "countries",
    label: "Country",
    pluralLabel: "Countries",
    companyScoped: false,
    columns: [
      { key: "name", label: "Name" },
      { key: "iso2", label: "ISO-2" },
      { key: "iso3", label: "ISO-3" },
      { key: "status", label: "Status" },
      { key: "shortName", label: "Short Name" },
    ],
    buildFields: async () => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "iso2", label: "Code", type: "text", required: true },
      { name: "shortName", label: "Short Name", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "regionId", label: "Region", type: "select", options: await regionOptions() },
      { name: "awbCurrencyId", label: "AWB Currency", type: "select", options: await currencyOptions() },
      { name: "localCurrencyId", label: "Local Currency", type: "select", options: await currencyOptions() },
      { name: "dialingCode", label: "Dialing Code", type: "text" },
      { name: "iso3", label: "ISO Alpha3 Code", type: "text", required: true },
      { name: "isoUnM49Code", label: "ISO UN M49 Code", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.country,
  },
  cities: {
    key: "cities",
    label: "City",
    pluralLabel: "Cities",
    companyScoped: false,
    columns: [
      { key: "code", label: "City Code" },
      { key: "name", label: "Name" },
      { key: "countryName", label: "Country" },
      { key: "stateCode", label: "State" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "City Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "countryId", label: "Country", type: "select", required: true, options: await countryOptions() },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "stateCode", label: "State Code", type: "text" },
      { name: "stateName", label: "State Name", type: "text" },
      { name: "districtCode", label: "District Code", type: "text" },
      { name: "districtName", label: "District Name", type: "text" },
      { name: "timeZone", label: "Time-Zone", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.city,
  },
  currencies: {
    key: "currencies",
    label: "Currency",
    pluralLabel: "Currencies",
    companyScoped: false,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "symbol", label: "Symbol" },
      { key: "status", label: "Status" },
      { key: "decimalPlaces", label: "Decimal Places" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Currency Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "decimalPlaces", label: "Decimal Places", type: "number", required: true },
      { name: "numberToBasic", label: "Number To Basic", type: "decimal" },
      { name: "shortName", label: "Short Name", type: "text" },
      { name: "symbol", label: "Symbol", type: "text" },
      { name: "prefix", label: "Prefix", type: "text" },
      { name: "suffix", label: "Suffix", type: "text" },
      { name: "icon", label: "Icon", type: "text" },
      { name: "ediCode", label: "EDI Code", type: "text" },
      { name: "languagePrefix", label: "Language Prefix", type: "text" },
      { name: "languageSuffix", label: "Language Suffix", type: "text" },
      { name: "languagePrefixAddon", label: "Language Prefix Addon", type: "text" },
      { name: "languageSuffixAddon", label: "Language Suffix Addon", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.currency,
  },
  "container-types": {
    key: "container-types",
    label: "Container Type",
    pluralLabel: "Container Types",
    companyScoped: false,
    columns: [
      { key: "isoCode", label: "ISO Code" },
      { key: "name", label: "Name" },
      { key: "teu", label: "TEU" },
      { key: "group", label: "Group" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "isoCode", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "typeCode", label: "Type Code", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "size", label: "Size", type: "text" },
      { name: "interiorWidthM", label: "Interior Width (Mtr)", type: "decimal" },
      { name: "interiorHeightM", label: "Interior Height (Mtr)", type: "decimal" },
      { name: "interiorLengthM", label: "Interior Length (Mtr)", type: "decimal" },
      { name: "teu", label: "No of TEU", type: "decimal", required: true },
      { name: "isHighCube", label: "Is High Cube", type: "checkbox" },
      { name: "volumeCbm", label: "Volume In CBM", type: "decimal" },
      { name: "volumeCft", label: "Volume In CFT", type: "decimal" },
      { name: "mpciIsoCode", label: "MPCI ISO Code", type: "text" },
      { name: "ediCode", label: "EDI Code", type: "text" },
      { name: "grossWeightKg", label: "Gross Weight (Kg)", type: "decimal" },
      { name: "grossWeightLb", label: "Gross Weight (Lb)", type: "decimal" },
      { name: "tareWeightKg", label: "Tare Weight (Kg)", type: "decimal" },
      { name: "tareWeightLb", label: "Tare Weight (Lb)", type: "decimal" },
      { name: "payloadWeightKg", label: "Payload Weight (Kg)", type: "decimal" },
      { name: "payloadWeightLb", label: "Payload Weight (Lb)", type: "decimal" },
      { name: "group", label: "Group", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.containerType,
  },
  locations: {
    key: "locations",
    label: "Location",
    pluralLabel: "Ports / Airports / Landports",
    companyScoped: false,
    columns: [
      { key: "type", label: "Type" },
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "countryName", label: "Country" },
      { key: "status", label: "Status" },
      { key: "iataCode", label: "IATA Code" },
    ],
    buildFields: async () => [
      {
        name: "type",
        label: "Type",
        type: "select",
        required: true,
        options: [
          { value: "AIRPORT", label: "Airport" },
          { value: "SEAPORT", label: "Seaport" },
          { value: "LANDPORT", label: "Landport" },
          { value: "PORT", label: "Port" },
        ],
      },
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "blName", label: "BL Name", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "iataCode", label: "IATA Code", type: "text" },
      { name: "isoCode", label: "ISO Code", type: "text" },
      { name: "blNoPrefix", label: "BL No Prefix", type: "text" },
      { name: "ediCode", label: "EDI Code", type: "text" },
      { name: "countryId", label: "Country", type: "select", required: true, options: await countryOptions() },
      { name: "cityId", label: "City", type: "select", options: await cityOptions() },
      { name: "regionId", label: "Region", type: "select", options: await regionOptions() },
      { name: "zoneId", label: "Zone", type: "select", options: await zoneOptions() },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.location,
  },
  commodities: {
    key: "commodities",
    label: "Commodity",
    pluralLabel: "Commodities",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "description", label: "Description" },
      { key: "hsCode", label: "HS Code" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "description", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "type", label: "Type", type: "text" },
      { name: "isHazardous", label: "Hazardous", type: "checkbox" },
      { name: "isPerishable", label: "Perishable", type: "checkbox" },
      { name: "isFlammable", label: "Flammable", type: "checkbox" },
      { name: "isTimber", label: "Timber", type: "checkbox" },
      { name: "reeferMinTemp", label: "Reefer Min Temperature", type: "decimal" },
      { name: "reeferMaxTemp", label: "Maximum Temperature", type: "decimal" },
      { name: "hasContainerVentilation", label: "Container Ventilation", type: "checkbox" },
      { name: "nmfcClass", label: "NMFC Class", type: "text" },
      { name: "hsCode", label: "HS Code", type: "text" },
      { name: "category", label: "Category", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.commodity,
  },
  "charge-masters": {
    key: "charge-masters",
    label: "Charge",
    pluralLabel: "Charge Master",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "basis", label: "Basis" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      {
        name: "basis",
        label: "Basis",
        type: "select",
        required: true,
        options: [
          { value: "PER_CONTAINER", label: "Per Container" },
          { value: "PER_KG", label: "Per Kg" },
          { value: "PER_CBM", label: "Per CBM" },
          { value: "PER_SHIPMENT", label: "Per Shipment" },
          { value: "PERCENTAGE", label: "Percentage" },
          { value: "FLAT", label: "Flat" },
        ],
      },
      { name: "defaultCurrencyId", label: "Default Currency", type: "select", options: await currencyOptions() },
      { name: "glAccountCode", label: "GL Account Code", type: "text" },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.chargeMaster,
  },
  "chart-of-accounts": {
    key: "chart-of-accounts",
    label: "Account",
    pluralLabel: "Chart of Accounts",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "type", label: "Type" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      {
        name: "type",
        label: "Type",
        type: "select",
        required: true,
        options: [
          { value: "ASSET", label: "Asset" },
          { value: "LIABILITY", label: "Liability" },
          { value: "EQUITY", label: "Equity" },
          { value: "INCOME", label: "Income" },
          { value: "EXPENSE", label: "Expense" },
        ],
      },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.chartOfAccount,
  },
  "edi-formats": {
    key: "edi-formats",
    label: "EDI Format",
    pluralLabel: "EDI Formats",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "country", label: "Country" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "country", label: "Country", type: "text" },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.ediFormat,
  },
  vessels: {
    key: "vessels",
    label: "Vessel",
    pluralLabel: "Vessels",
    companyScoped: true,
    columns: [
      { key: "name", label: "Name" },
      { key: "code", label: "Code" },
      { key: "imoNumber", label: "IMO No." },
      { key: "flag", label: "Flag" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "vesselIdNo", label: "Vessel ID", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "type", label: "Type", type: "text" },
      { name: "nationality", label: "Vessel Nationality", type: "text" },
      { name: "builtOnYear", label: "Built On Year", type: "number" },
      { name: "imoNumber", label: "IMO No", type: "text" },
      { name: "size", label: "Size", type: "text" },
      { name: "draught", label: "Draught", type: "decimal" },
      { name: "draughtWeight", label: "Draught Weight", type: "decimal" },
      { name: "grossTonnage", label: "Gross Tonnage", type: "decimal" },
      { name: "netTonnage", label: "Net Tonnage", type: "decimal" },
      { name: "owner", label: "Owner", type: "text" },
      { name: "manager", label: "Manager", type: "text" },
      { name: "placeOfBuild", label: "Place of Build", type: "text" },
      { name: "builder", label: "Builder", type: "text" },
      { name: "callsign", label: "Callsign", type: "text" },
      { name: "flag", label: "Flag", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.vessel,
  },
  voyages: {
    key: "voyages",
    label: "Voyage",
    pluralLabel: "Voyages",
    companyScoped: false,
    columns: [
      { key: "vesselName", label: "Vessel" },
      { key: "voyageNo", label: "Voyage No." },
      { key: "polName", label: "POL" },
      { key: "podName", label: "POD" },
      { key: "etd", label: "ETD" },
      { key: "eta", label: "ETA" },
      { key: "status", label: "Status" },
    ],
    buildFields: async (companyId) => [
      { name: "voyageNo", label: "Voyage Code", type: "text", required: true },
      { name: "vesselId", label: "Vessel Name", type: "select", required: true, options: await vesselOptions(companyId) },
      { name: "smeAccountName", label: "SME Account Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
      { name: "polId", label: "Port of Loading", type: "select", required: true, options: await locationOptions() },
      { name: "podId", label: "Port of Discharge", type: "select", required: true, options: await locationOptions() },
      { name: "etd", label: "ETD", type: "date" },
      { name: "eta", label: "ETA", type: "date" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.voyage,
  },
  zones: {
    key: "zones",
    label: "Zone",
    pluralLabel: "Zones",
    companyScoped: false,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Zone Code", type: "text", required: true },
      { name: "name", label: "Zone Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.zone,
  },
  regions: {
    key: "regions",
    label: "Region",
    pluralLabel: "Regions",
    companyScoped: false,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Region Code", type: "text", required: true },
      { name: "name", label: "Region Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.region,
  },
  "rate-basis": {
    key: "rate-basis",
    label: "Rate Basis",
    pluralLabel: "Rate Basis",
    companyScoped: false,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
      { key: "type", label: "Type" },
    ],
    // TODO(04): the form's listed formula fields (BLP_VOLUME, BLP_GWEIGHT,
    // etc.) are reference info shown on the form, not stored per-record.
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "languageName", label: "Language Name", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "ediCode", label: "EDI Code", type: "text" },
      { name: "calculationMethod", label: "Calculation Method", type: "text" },
      { name: "type", label: "Type", type: "text" },
      { name: "containerTypeId", label: "Container Type", type: "select", options: await containerTypeOptions() },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.rateBasis,
  },
  "hs-codes": {
    key: "hs-codes",
    label: "HS Code",
    pluralLabel: "HS Codes",
    companyScoped: false,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "section", label: "Section" },
      { key: "chapter", label: "Chapter" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Record Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "section", label: "Section", type: "text" },
      { name: "chapter", label: "Chapter", type: "text" },
      { name: "heading", label: "Heading", type: "text" },
      { name: "subHeading", label: "Subheading", type: "text" },
      { name: "unit", label: "Unit", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.hsCode,
  },
  packs: {
    key: "packs",
    label: "Pack",
    pluralLabel: "Pack",
    companyScoped: false,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Pack Name", type: "text", required: true },
      { name: "ediCode", label: "Pack EDI Code", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.packType,
  },
  divisions: {
    key: "divisions",
    label: "Division",
    pluralLabel: "Divisions",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Division Code", type: "text", required: true },
      { name: "name", label: "Division Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.division,
  },
  designations: {
    key: "designations",
    label: "Designation",
    pluralLabel: "Designations",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.designation,
  },
  categories: {
    key: "categories",
    label: "Category",
    pluralLabel: "Category Master",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
      { key: "master", label: "Master" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
      // TODO(04): "Master" column's exact semantics (parent category vs.
      // a top-level flag) aren't confirmed — free text pending confirmation.
      { name: "master", label: "Master", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.categoryMaster,
  },
  "organization-groups": {
    key: "organization-groups",
    label: "Organization Group",
    pluralLabel: "Organization Groups",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "type", label: "Type" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "type", label: "Type", type: "text" },
      { name: "website", label: "Website", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.organizationGroup,
  },
  clauses: {
    key: "clauses",
    label: "Clause",
    pluralLabel: "Clause Master",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "type", label: "Type" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async (companyId) => [
      { name: "code", label: "Clause Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
      { name: "text", label: "Description", type: "text" },
      { name: "carrierOrgId", label: "Carrier", type: "select", required: true, options: await carrierOrgOptions(companyId) },
      {
        name: "type",
        label: "Clause Type",
        type: "select",
        required: true,
        options: [
          { value: "CLAUSE", label: "Clause" },
          { value: "STAMP", label: "Stamp" },
          { value: "PROVISION", label: "Provision" },
        ],
      },
      { name: "stampIdentifier", label: "Stamp Identifier", type: "text" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.clauseMaster,
  },
  "online-tariffs": {
    key: "online-tariffs",
    label: "Online Tariff",
    pluralLabel: "Online Tariff Master",
    companyScoped: true,
    moduleCode: "QUOTATION",
    columns: [
      { key: "branchName", label: "Branch" },
      { key: "department", label: "Department" },
      { key: "orgName", label: "Organization" },
      { key: "lineNo", label: "Line No" },
      { key: "status", label: "Status" },
      { key: "description", label: "Description" },
      { key: "ofd", label: "OFD" },
      { key: "incoTerm", label: "INCO Term" },
      { key: "unit", label: "Unit" },
      { key: "qtyFrom", label: "Qty From" },
      { key: "qtyTo", label: "Qty To" },
      { key: "originName", label: "Origin" },
      { key: "destinationName", label: "Destination" },
      { key: "sale", label: "Sale" },
      { key: "saleMin", label: "Sale min" },
      { key: "saleMax", label: "Sale max" },
      { key: "remarks", label: "Remarks" },
    ],
    buildFields: async (companyId) => [
      { name: "branchId", label: "Branch", type: "select", options: await branchOptions(companyId) },
      { name: "department", label: "Department", type: "select", options: DEPARTMENT_OPTIONS },
      { name: "orgId", label: "Organization", type: "select", options: await organizationOptions(companyId) },
      { name: "lineNo", label: "Line No", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "description", label: "Description", type: "text" },
      { name: "ofd", label: "OFD", type: "text" },
      { name: "incoTerm", label: "INCO Term", type: "text" },
      { name: "unit", label: "Unit", type: "text" },
      { name: "qtyFrom", label: "Qty From", type: "decimal" },
      { name: "qtyTo", label: "Qty To", type: "decimal" },
      { name: "originId", label: "Origin", type: "select", options: await locationOptions() },
      { name: "destinationId", label: "Destination", type: "select", options: await locationOptions() },
      { name: "sale", label: "Sale", type: "decimal" },
      { name: "saleMin", label: "Sale min", type: "decimal" },
      { name: "saleMax", label: "Sale max", type: "decimal" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.onlineTariff,
  },
  // Employee moved to a bespoke tabbed page (src/app/(app)/hr/employees) —
  // it's a full-tabbed master like Organization, not a fit for the generic
  // single-column modal. See EmployeeForm.tsx.

  // 09-Dec-2026 Masters-page gap-closure — 5 tier-1 masters live-verified
  // against fresacloud.com (Activity Master, Container Inventory, Storage
  // Slab Master, Sales Call Activity, Port Clause Map).
  activities: {
    key: "activities",
    label: "Activity",
    pluralLabel: "Activity Master",
    companyScoped: true,
    columns: [
      { key: "code", label: "Code" },
      { key: "name", label: "Name" },
      { key: "type", label: "Type" },
      { key: "department", label: "Department" },
      { key: "status", label: "Status" },
    ],
    buildFields: async (companyId) => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "type", label: "Type", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "department", label: "Department", type: "select", options: DEPARTMENT_OPTIONS },
      { name: "organizationId", label: "Organization", type: "select", options: await organizationOptions(companyId) },
      { name: "previousActivityId", label: "Previous Activity", type: "select", options: await activityOptions(companyId) },
      { name: "nextActivityId", label: "Next Activity", type: "select", options: await activityOptions(companyId) },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.activityMaster,
  },
  "container-inventory": {
    key: "container-inventory",
    label: "Container Inventory",
    pluralLabel: "Container Inventory",
    companyScoped: true,
    columns: [
      { key: "containerNo", label: "Container No." },
      { key: "containerTypeName", label: "Container Type" },
      { key: "containerStatus", label: "Container Status" },
      { key: "leaseOwnType", label: "Lease/Own Type" },
      { key: "leaseOrgName", label: "Lease Organization" },
      { key: "currencyCode", label: "Currency" },
      { key: "status", label: "Status" },
    ],
    buildFields: async (companyId) => [
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "containerNo", label: "Container No.", type: "text", required: true },
      { name: "containerTypeId", label: "Container Type", type: "select", required: true, options: await containerTypeOptions() },
      {
        name: "containerStatus",
        label: "Container Status",
        type: "select",
        required: true,
        options: ["AVAILABLE", "ON LEASE", "ON HIRE", "OFF HIRE", "DAMAGED", "SOLD"].map((o) => ({ value: o, label: o })),
      },
      {
        name: "leaseOwnType",
        label: "Lease Own Type",
        type: "select",
        required: true,
        options: [
          { value: "LEASE", label: "Lease" },
          { value: "OWN", label: "Own" },
        ],
      },
      { name: "leaseOrganizationId", label: "Lease Organization", type: "select", options: await organizationOptions(companyId) },
      { name: "purchaseDate", label: "Purchase Date", type: "date" },
      { name: "onHireDate", label: "On Hire Date", type: "date" },
      { name: "onHireLocation", label: "On Hire Location", type: "text" },
      { name: "offHireDate", label: "Off Hire Date", type: "date" },
      { name: "offHireLocation", label: "Off Hire Location", type: "text" },
      { name: "leaseAmount", label: "Lease Amount", type: "decimal" },
      { name: "currencyId", label: "Currency", type: "select", options: await currencyOptions() },
      { name: "stickerCompleted", label: "Sticker Completed", type: "checkbox" },
      { name: "tareWeightKg", label: "Tare Weight (KGS)", type: "decimal" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.containerInventory,
  },
  "storage-slabs": {
    key: "storage-slabs",
    label: "Storage Slab",
    pluralLabel: "Storage Slab Master",
    companyScoped: true,
    columns: [
      { key: "chargeDescriptionName", label: "Charge Description" },
      { key: "branchName", label: "Branch" },
      { key: "organizationName", label: "Organization" },
      { key: "fromDay", label: "From (Day)" },
      { key: "toDay", label: "To (Day)" },
      { key: "saleRate", label: "Sale Rate" },
      { key: "status", label: "Status" },
    ],
    buildFields: async (companyId) => [
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "branchId", label: "Branch", type: "select", options: await branchOptions(companyId) },
      { name: "department", label: "Department", type: "select", options: DEPARTMENT_OPTIONS },
      { name: "organizationId", label: "Organization / CFS / Carrier", type: "select", options: await organizationOptions(companyId) },
      { name: "effectiveDate", label: "Effective Date", type: "date" },
      { name: "expiryDate", label: "Expiry Date", type: "date" },
      { name: "chargeMasterId", label: "Charge Description", type: "select", required: true, options: await chargeMasterOptions(companyId) },
      { name: "unit", label: "Unit", type: "text" },
      { name: "containerUnit", label: "Container Unit", type: "text" },
      { name: "saleCurrencyId", label: "Sale Currency", type: "select", options: await currencyOptions() },
      { name: "fromDay", label: "From (Day)", type: "number" },
      { name: "toDay", label: "To (Day)", type: "number" },
      { name: "saleRate", label: "Sale Rate", type: "decimal" },
      { name: "saleMinimum", label: "Sale Minimum", type: "decimal" },
      { name: "isRateFromBeginning", label: "Is Rate From Beginning", type: "checkbox" },
      { name: "isStoragePerDay", label: "Is Storage Per Day", type: "checkbox" },
      { name: "hsnType", label: "Hsn Type", type: "text" },
      {
        name: "breakdownType",
        label: "Breakdown Type",
        type: "select",
        options: [
          { value: "SLAB", label: "Slab" },
          { value: "FLAT", label: "Flat" },
        ],
      },
      { name: "volume", label: "Volume", type: "decimal" },
      { name: "grossWeightTons", label: "Gross Weight (Tons)", type: "decimal" },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.storageSlab,
  },
  "sales-call-activities": {
    key: "sales-call-activities",
    label: "Sales Call Activity",
    pluralLabel: "Sales Call Activity",
    companyScoped: true,
    moduleCode: "SALES",
    columns: [
      { key: "displayName", label: "Display Name" },
      { key: "status", label: "Status" },
      { key: "returnValue", label: "Return Value" },
    ],
    buildFields: async () => [
      { name: "displayName", label: "Display Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "returnValue", label: "Return Value", type: "text" },
    ],
    delegate: prisma.salesCallActivity,
  },
  "port-clause-maps": {
    key: "port-clause-maps",
    label: "Port Clause Map",
    pluralLabel: "Port Clause Map",
    companyScoped: true,
    columns: [
      { key: "portName", label: "Port" },
      { key: "clauseName", label: "Clause" },
      { key: "status", label: "Status" },
    ],
    buildFields: async (companyId) => [
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "clauseId", label: "Clause", type: "select", required: true, options: await clauseOptions(companyId) },
      { name: "portId", label: "Port Code", type: "select", required: true, options: await locationOptions() },
      { name: "remarks", label: "Remarks", type: "text" },
    ],
    delegate: prisma.portClauseMap,
  },
  "tracking-users": {
    key: "tracking-users",
    label: "Tracking User",
    pluralLabel: "Tracking Users",
    companyScoped: true,
    columns: [
      { key: "userName", label: "User Name" },
      { key: "displayName", label: "Display Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "userName", label: "User Name", type: "text", required: true },
      { name: "displayName", label: "Display Name", type: "text", required: true },
      { name: "firstName", label: "First Name", type: "text" },
      { name: "middleName", label: "Middle Name", type: "text" },
      { name: "lastName", label: "Last Name", type: "text" },
      { name: "dateOfBirth", label: "Date of Birth", type: "date" },
      { name: "website", label: "Website", type: "text" },
      { name: "status", label: "Status", type: "select", required: true, options: STATUS_OPTIONS },
      { name: "homePageNo", label: "Home Page No", type: "text" },
      { name: "aboutUser", label: "About User", type: "text" },
    ],
    delegate: prisma.trackingUser,
  },
};

export function getMasterDef(key: string): MasterDef | undefined {
  return MASTER_REGISTRY[key];
}
