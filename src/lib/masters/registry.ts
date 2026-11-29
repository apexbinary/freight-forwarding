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
    ],
    buildFields: async () => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "iso2", label: "ISO-2", type: "text", required: true },
      { name: "iso3", label: "ISO-3", type: "text", required: true },
    ],
    delegate: prisma.country,
  },
  cities: {
    key: "cities",
    label: "City",
    pluralLabel: "Cities",
    companyScoped: false,
    columns: [
      { key: "name", label: "Name" },
      { key: "countryName", label: "Country" },
      { key: "stateCode", label: "State" },
    ],
    buildFields: async () => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "countryId", label: "Country", type: "select", required: true, options: await countryOptions() },
      { name: "stateCode", label: "State Code", type: "text" },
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
    ],
    buildFields: async () => [
      { name: "code", label: "ISO Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "symbol", label: "Symbol", type: "text" },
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
    ],
    buildFields: async () => [
      { name: "isoCode", label: "ISO Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "teu", label: "TEU", type: "decimal", required: true },
      { name: "group", label: "Group", type: "text" },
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
      { name: "countryId", label: "Country", type: "select", required: true, options: await countryOptions() },
      { name: "cityId", label: "City", type: "select", options: await cityOptions() },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.location,
  },
  commodities: {
    key: "commodities",
    label: "Commodity",
    pluralLabel: "Commodities",
    companyScoped: true,
    columns: [
      { key: "description", label: "Description" },
      { key: "hsCode", label: "HS Code" },
      { key: "category", label: "Category" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "description", label: "Description", type: "text", required: true },
      { name: "hsCode", label: "HS Code", type: "text" },
      { name: "category", label: "Category", type: "text" },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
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
      { key: "imoNumber", label: "IMO No." },
      { key: "flag", label: "Flag" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "imoNumber", label: "IMO No.", type: "text" },
      { name: "flag", label: "Flag", type: "text" },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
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
    ],
    buildFields: async (companyId) => [
      { name: "vesselId", label: "Vessel", type: "select", required: true, options: await vesselOptions(companyId) },
      { name: "voyageNo", label: "Voyage No.", type: "text", required: true },
      { name: "polId", label: "Port of Loading", type: "select", required: true, options: await locationOptions() },
      { name: "podId", label: "Port of Discharge", type: "select", required: true, options: await locationOptions() },
      { name: "etd", label: "ETD", type: "date" },
      { name: "eta", label: "ETA", type: "date" },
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
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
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
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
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
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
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
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "section", label: "Section", type: "text" },
      { name: "chapter", label: "Chapter", type: "text" },
      { name: "heading", label: "Heading", type: "text" },
      { name: "subHeading", label: "Sub Heading", type: "text" },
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
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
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
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.division,
  },
  designations: {
    key: "designations",
    label: "Designation",
    pluralLabel: "Designations",
    companyScoped: true,
    columns: [
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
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
    ],
    buildFields: async () => [
      { name: "code", label: "Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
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
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.organizationGroup,
  },
  clauses: {
    key: "clauses",
    label: "Clause",
    pluralLabel: "Clause Master",
    companyScoped: true,
    columns: [
      { key: "type", label: "Type" },
      { key: "name", label: "Name" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      {
        name: "type",
        label: "Type",
        type: "select",
        required: true,
        options: [
          { value: "CLAUSE", label: "Clause" },
          { value: "STAMP", label: "Stamp" },
          { value: "PROVISION", label: "Provision" },
        ],
      },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "text", label: "Text", type: "text" },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.clauseMaster,
  },
  employees: {
    key: "employees",
    label: "Employee",
    pluralLabel: "Employees",
    companyScoped: true,
    moduleCode: "HR",
    columns: [
      { key: "employeeCode", label: "Code" },
      { key: "name", label: "Name" },
      { key: "designation", label: "Designation" },
      { key: "department", label: "Department" },
      { key: "status", label: "Status" },
    ],
    buildFields: async () => [
      { name: "employeeCode", label: "Employee Code", type: "text", required: true },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "designation", label: "Designation", type: "text" },
      { name: "department", label: "Department", type: "text" },
      { name: "email", label: "Email", type: "text" },
      { name: "phone", label: "Phone", type: "text" },
      { name: "joiningDate", label: "Joining Date", type: "date" },
      { name: "monthlySalary", label: "Monthly Salary", type: "decimal" },
      { name: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
    ],
    delegate: prisma.employee,
  },
};

export function getMasterDef(key: string): MasterDef | undefined {
  return MASTER_REGISTRY[key];
}
