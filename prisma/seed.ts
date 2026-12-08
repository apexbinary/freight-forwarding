import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

const MODULES = [
  { code: "CUSTOMER_SERVICE", name: "Customer Service", sortOrder: 1 },
  { code: "OPERATIONS", name: "Operations", sortOrder: 2 },
  { code: "DOCUMENTATION", name: "Documentation", sortOrder: 3 },
  { code: "HR", name: "HR", sortOrder: 4 },
  { code: "MANAGEMENT", name: "Management", sortOrder: 5 },
  { code: "MASTERS", name: "Masters", sortOrder: 6 },
  { code: "QUOTATION", name: "Quotations", sortOrder: 7 },
  { code: "SALES", name: "Sales", sortOrder: 8 },
  { code: "ACCOUNTS", name: "Accounts", sortOrder: 9 },
  { code: "SETTINGS", name: "Settings", sortOrder: 10 },
  { code: "ADMINISTRATOR", name: "Administrator", sortOrder: 11 },
];

async function main() {
  const company = await prisma.company.upsert({
    where: { code: "DEMO" },
    update: {},
    create: { code: "DEMO", name: "Demo Freight Forwarding Co." },
  });

  const branch = await prisma.branch.upsert({
    where: { companyId_code: { companyId: company.id, code: "HQ" } },
    update: {},
    create: { companyId: company.id, code: "HQ", name: "Head Office" },
  });

  // Extra branches so the SSO "Initial Branch" picker has real options to
  // mirror the source app's multi-branch Company List step.
  const otherBranches = await Promise.all(
    [
      { code: "MUM", name: "Mumbai" },
      { code: "CHN", name: "Chennai" },
    ].map((b) =>
      prisma.branch.upsert({
        where: { companyId_code: { companyId: company.id, code: b.code } },
        update: {},
        create: { companyId: company.id, ...b },
      })
    )
  );

  for (const m of MODULES) {
    await prisma.module.upsert({
      where: { code: m.code },
      update: { name: m.name, sortOrder: m.sortOrder },
      create: m,
    });
  }
  const allModules = await prisma.module.findMany();

  const passwordHash = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: { companyId_username: { companyId: company.id, username: "admin" } },
    update: {},
    create: {
      companyId: company.id,
      defaultBranchId: branch.id,
      username: "admin",
      displayName: "Administrator",
      email: "admin@demo-ffw.local",
      passwordHash,
    },
  });

  for (const m of allModules) {
    await prisma.userModuleAccess.upsert({
      where: { userId_moduleId: { userId: admin.id, moduleId: m.id } },
      update: {},
      create: { userId: admin.id, moduleId: m.id },
    });
  }

  for (const b of [branch, ...otherBranches]) {
    await prisma.userBranchAccess.upsert({
      where: { userId_branchId: { userId: admin.id, branchId: b.id } },
      update: {},
      create: { userId: admin.id, branchId: b.id },
    });
  }

  // --- Global reference masters ---
  const countries = await Promise.all(
    [
      { iso2: "IN", iso3: "IND", name: "India" },
      { iso2: "AE", iso3: "ARE", name: "United Arab Emirates" },
      { iso2: "US", iso3: "USA", name: "United States" },
      { iso2: "SG", iso3: "SGP", name: "Singapore" },
    ].map((c) =>
      prisma.country.upsert({ where: { iso2: c.iso2 }, update: {}, create: c })
    )
  );
  const [india, uae, usa, singapore] = countries;

  const mumbai =
    (await prisma.city.findFirst({ where: { name: "Mumbai", countryId: india.id } })) ??
    (await prisma.city.create({ data: { name: "Mumbai", countryId: india.id, stateCode: "MH" } }));
  const dubai =
    (await prisma.city.findFirst({ where: { name: "Dubai", countryId: uae.id } })) ??
    (await prisma.city.create({ data: { name: "Dubai", countryId: uae.id } }));

  const currencies = await Promise.all(
    [
      { code: "USD", name: "US Dollar", symbol: "$" },
      { code: "INR", name: "Indian Rupee", symbol: "₹" },
      { code: "AED", name: "UAE Dirham", symbol: "د.إ" },
    ].map((c) => prisma.currency.upsert({ where: { code: c.code }, update: {}, create: c }))
  );
  const [usd] = currencies;

  await Promise.all(
    [
      { isoCode: "20GP", name: "20ft General Purpose", teu: "1.0", group: "DRY" },
      { isoCode: "40GP", name: "40ft General Purpose", teu: "2.0", group: "DRY" },
      { isoCode: "40HC", name: "40ft High Cube", teu: "2.0", group: "DRY" },
      { isoCode: "20RF", name: "20ft Reefer", teu: "1.0", group: "REEFER" },
    ].map((c) =>
      prisma.containerType.upsert({
        where: { isoCode: c.isoCode },
        update: {},
        create: c,
      })
    )
  );

  const jnpt = await prisma.location.upsert({
    where: { type_code: { type: "SEAPORT", code: "INNSA" } },
    update: {},
    create: { type: "SEAPORT", code: "INNSA", name: "Nhava Sheva (JNPT)", countryId: india.id, cityId: mumbai.id },
  });
  const jebelAli = await prisma.location.upsert({
    where: { type_code: { type: "SEAPORT", code: "AEJEA" } },
    update: {},
    create: { type: "SEAPORT", code: "AEJEA", name: "Jebel Ali", countryId: uae.id, cityId: dubai.id },
  });
  await prisma.location.upsert({
    where: { type_code: { type: "AIRPORT", code: "BOM" } },
    update: {},
    create: { type: "AIRPORT", code: "BOM", name: "Chhatrapati Shivaji Maharaj Intl", countryId: india.id, cityId: mumbai.id },
  });

  // --- Tenant-managed masters ---
  const org = await prisma.organization.upsert({
    where: { companyId_code: { companyId: company.id, code: "CUST001" } },
    update: {},
    create: {
      companyId: company.id,
      code: "CUST001",
      name: "Acme Global Traders",
      primaryType: "Importer/Exporter",
      email: "ops@acmeglobal.example",
      countryId: india.id,
      cityId: mumbai.id,
      categories: { create: [{ category: "CLIENT" }] },
      addresses: { create: [{ type: "PRIMARY", line1: "Plot 12, MIDC", stateCode: "MH", pinCode: "400701" }] },
      contacts: { create: [{ name: "Rahul Shah", designation: "Logistics Manager", email: "rahul@acmeglobal.example", isPrimary: true }] },
    },
  });
  await prisma.organizationAccount.upsert({
    where: { organizationId_branchId_currencyId: { organizationId: org.id, branchId: branch.id, currencyId: usd.id } },
    update: {},
    create: { organizationId: org.id, branchId: branch.id, currencyId: usd.id, coaCode: "AR-CUST001-USD" },
  });

  await prisma.commodity.upsert({
    where: { companyId_description: { companyId: company.id, description: "General Cargo" } },
    update: {},
    create: { companyId: company.id, description: "General Cargo", hsCode: "9999.00", category: "General" },
  });

  await prisma.chargeMaster.upsert({
    where: { companyId_code: { companyId: company.id, code: "OFR" } },
    update: {},
    create: { companyId: company.id, code: "OFR", name: "Ocean Freight", basis: "PER_CONTAINER", defaultCurrencyId: usd.id },
  });

  const vessel =
    (await prisma.vessel.findFirst({ where: { companyId: company.id, name: "MSC AURORA" } })) ??
    (await prisma.vessel.create({
      data: { companyId: company.id, name: "MSC AURORA", imoNumber: "9876543", flag: "Panama" },
    }));

  await prisma.voyage.upsert({
    where: { vesselId_voyageNo: { vesselId: vessel.id, voyageNo: "026W" } },
    update: {},
    create: {
      vesselId: vessel.id,
      voyageNo: "026W",
      polId: jnpt.id,
      podId: jebelAli.id,
      etd: new Date("2026-12-05"),
      eta: new Date("2026-12-12"),
    },
  });

  const standardAccounts: { code: string; name: string; type: "ASSET" | "LIABILITY" | "INCOME" | "EXPENSE" }[] = [
    { code: "AR", name: "Accounts Receivable", type: "ASSET" },
    { code: "AP", name: "Accounts Payable", type: "LIABILITY" },
    { code: "SALES", name: "Sales Revenue", type: "INCOME" },
    { code: "COGS", name: "Cost of Services", type: "EXPENSE" },
    { code: "CASH", name: "Cash / Bank", type: "ASSET" },
  ];
  await Promise.all(
    standardAccounts.map((a) =>
      prisma.chartOfAccount.upsert({
        where: { companyId_code: { companyId: company.id, code: a.code } },
        update: {},
        create: { companyId: company.id, ...a },
      })
    )
  );

  const ediFormats = [
    { code: "AGENT100", name: "Agent EDI File 100", country: null },
    { code: "AGENT110", name: "Agent EDI File 110", country: null },
    { code: "AGENT120", name: "Agent EDI File 120", country: null },
    { code: "AGENT130", name: "Agent EDI File 130", country: null },
    { code: "IAL_INDIA", name: "CCTL IAL EDI - India", country: "India" },
    { code: "CCN_FWB_FHL", name: "CCN FWB/FHL EDI", country: "Singapore" },
    { code: "CGM", name: "CGM EDI", country: null },
  ];
  await Promise.all(
    ediFormats.map((f) =>
      prisma.ediFormat.upsert({
        where: { companyId_code: { companyId: company.id, code: f.code } },
        update: {},
        create: { companyId: company.id, ...f },
      })
    )
  );

  const employees = [
    { employeeCode: "EMP001", name: "Priya Nair", designation: "Operations Executive", department: "Sea Export FCL", monthlySalary: "45000.00" },
    { employeeCode: "EMP002", name: "Arjun Mehta", designation: "Accounts Executive", department: "Accounts", monthlySalary: "40000.00" },
  ];
  await Promise.all(
    employees.map((e) =>
      prisma.employee.upsert({
        where: { companyId_employeeCode: { companyId: company.id, employeeCode: e.employeeCode } },
        update: {},
        create: { companyId: company.id, ...e, joiningDate: new Date("2026-01-15") },
      })
    )
  );

  // --- New reference masters (global) ---
  await Promise.all(
    [
      { code: "SZ", name: "South Zone" },
      { code: "NZ", name: "North Zone" },
      { code: "WZ", name: "West Zone" },
      { code: "EZ", name: "East Zone" },
    ].map((z) => prisma.zone.upsert({ where: { code: z.code }, update: {}, create: z }))
  );

  await Promise.all(
    [
      { code: "SEA", name: "South East Asia" },
      { code: "AP", name: "Asia Pacific" },
      { code: "ME", name: "Middle East" },
    ].map((r) => prisma.region.upsert({ where: { code: r.code }, update: {}, create: r }))
  );

  await Promise.all(
    [
      { code: "EA", name: "Each" },
      { code: "F", name: "Per Pallet" },
      { code: "CBM", name: "Per Cubic Feet" },
    ].map((r) => prisma.rateBasis.upsert({ where: { code: r.code }, update: {}, create: r }))
  );

  await Promise.all(
    [
      { code: "8471", name: "Automatic data processing machines", section: "XVI", chapter: "84" },
      { code: "6109", name: "T-shirts, singlets and other vests, knitted", section: "XI", chapter: "61" },
    ].map((h) => prisma.hsCode.upsert({ where: { code: h.code }, update: {}, create: h }))
  );

  await Promise.all(
    [
      { code: "BOX", name: "Boxes" },
      { code: "BAG", name: "Bags" },
      { code: "PLT", name: "Pallets" },
      { code: "BDL", name: "Bundles" },
    ].map((p) => prisma.packType.upsert({ where: { code: p.code }, update: {}, create: p }))
  );

  // --- New reference masters (company-scoped) ---
  await Promise.all(
    [
      { code: "FF", name: "Freight Forwarding" },
      { code: "WH", name: "Warehouse" },
    ].map((d) =>
      prisma.division.upsert({
        where: { companyId_code: { companyId: company.id, code: d.code } },
        update: {},
        create: { companyId: company.id, ...d },
      })
    )
  );

  await Promise.all(
    ["Manager", "Chairman", "HR Executive", "Admin"].map((name) =>
      prisma.designation.upsert({
        where: { companyId_name: { companyId: company.id, name } },
        update: {},
        create: { companyId: company.id, name },
      })
    )
  );

  await Promise.all(
    [
      { code: "ORG_AGT", name: "Origin Agent" },
      { code: "DEL_AGT", name: "Delivery Agent" },
      { code: "SHPR", name: "Shipper" },
    ].map((c) =>
      prisma.categoryMaster.upsert({
        where: { companyId_code: { companyId: company.id, code: c.code } },
        update: {},
        create: { companyId: company.id, ...c },
      })
    )
  );

  await prisma.organizationGroup.upsert({
    where: { companyId_code: { companyId: company.id, code: "ATL_GRP" } },
    update: {},
    create: { companyId: company.id, code: "ATL_GRP", name: "ATL Group", type: "Corporate" },
  });

  await prisma.clauseMaster.upsert({
    where: { id: `${company.id}-seed-clause-freight-prepaid` },
    update: {},
    create: {
      id: `${company.id}-seed-clause-freight-prepaid`,
      companyId: company.id,
      type: "CLAUSE",
      name: "Freight Prepaid",
      text: "Freight charges have been prepaid at origin.",
    },
  });

  console.log("Seed complete.");
  console.log(`Company: ${company.name} (${company.code})`);
  console.log("Login: admin / admin123");
  void usa;
  void singapore;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
