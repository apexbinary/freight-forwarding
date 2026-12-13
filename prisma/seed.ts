import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const adapter = new PrismaPg(process.env.DATABASE_URL!);
const prisma = new PrismaClient({ adapter });

const DEFAULT_PASSWORD = "admin123";

async function resetDatabase() {
  const tables: { tablename: string }[] = await prisma.$queryRawUnsafe(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`
  );
  if (tables.length === 0) return;
  const names = tables.map((t) => `"${t.tablename}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${names} RESTART IDENTITY CASCADE`);
  console.log(`Truncated ${tables.length} tables.`);
}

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

function d(dateStr: string) {
  return new Date(dateStr);
}

async function main() {
  await resetDatabase();

  // -------------------------------------------------------------------------
  // Platform: company, branches, modules, roles, users
  // -------------------------------------------------------------------------
  const company = await prisma.company.create({
    data: { code: "DEMO", name: "Horizon Line Freight Forwarders Pvt. Ltd." },
  });

  const [hq, mum, chn, dxb] = await Promise.all(
    [
      { code: "HQ", name: "Mumbai Head Office" },
      { code: "MUM", name: "Mumbai Branch" },
      { code: "CHN", name: "Chennai Branch" },
      { code: "DXB", name: "Dubai Branch" },
    ].map((b) => prisma.branch.create({ data: { companyId: company.id, ...b } }))
  );
  const branches = [hq, mum, chn, dxb];

  for (const m of MODULES) {
    await prisma.module.upsert({ where: { code: m.code }, update: { name: m.name, sortOrder: m.sortOrder }, create: m });
  }
  const allModules = await prisma.module.findMany();
  const moduleByCode = Object.fromEntries(allModules.map((m) => [m.code, m]));

  const roleAdmin = await prisma.role.create({ data: { companyId: company.id, name: "Administrator", description: "Full system access" } });
  const roleOps = await prisma.role.create({ data: { companyId: company.id, name: "Operations", description: "Operations & Customer Service staff" } });
  const roleSales = await prisma.role.create({ data: { companyId: company.id, name: "Sales", description: "Sales & Quotation staff" } });
  const roleAccounts = await prisma.role.create({ data: { companyId: company.id, name: "Accounts", description: "Accounts & Finance staff" } });
  const roleHr = await prisma.role.create({ data: { companyId: company.id, name: "HR", description: "Human Resources staff" } });

  for (const m of allModules) {
    await prisma.rolePermission.create({
      data: { roleId: roleAdmin.id, moduleId: m.id, canView: true, canCreate: true, canEdit: true, canDelete: true },
    });
  }
  const opsModules = ["CUSTOMER_SERVICE", "OPERATIONS", "DOCUMENTATION", "MASTERS", "QUOTATION"];
  for (const code of opsModules) {
    await prisma.rolePermission.create({ data: { roleId: roleOps.id, moduleId: moduleByCode[code].id, canView: true, canCreate: true, canEdit: true, canDelete: code !== "MASTERS" } });
  }
  const salesModules = ["SALES", "QUOTATION", "CUSTOMER_SERVICE", "MASTERS"];
  for (const code of salesModules) {
    await prisma.rolePermission.create({ data: { roleId: roleSales.id, moduleId: moduleByCode[code].id, canView: true, canCreate: true, canEdit: true, canDelete: false } });
  }
  const accountsModules = ["ACCOUNTS", "MASTERS", "MANAGEMENT"];
  for (const code of accountsModules) {
    await prisma.rolePermission.create({ data: { roleId: roleAccounts.id, moduleId: moduleByCode[code].id, canView: true, canCreate: true, canEdit: true, canDelete: code === "ACCOUNTS" } });
  }
  for (const code of ["HR", "MASTERS"]) {
    await prisma.rolePermission.create({ data: { roleId: roleHr.id, moduleId: moduleByCode[code].id, canView: true, canCreate: true, canEdit: true, canDelete: false } });
  }

  const passwordHash = await bcrypt.hash(DEFAULT_PASSWORD, 10);
  const userSeed = [
    { username: "admin", displayName: "Administrator", email: "admin@horizonline-ffw.com", branch: hq, role: roleAdmin, modules: allModules.map((m) => m.code), allBranches: true },
    { username: "priya.nair", displayName: "Priya Nair", email: "priya.nair@horizonline-ffw.com", branch: mum, role: roleOps, modules: opsModules, allBranches: false },
    { username: "arjun.mehta", displayName: "Arjun Mehta", email: "arjun.mehta@horizonline-ffw.com", branch: hq, role: roleAccounts, modules: accountsModules, allBranches: false },
    { username: "rohan.deshpande", displayName: "Rohan Deshpande", email: "rohan.deshpande@horizonline-ffw.com", branch: mum, role: roleSales, modules: salesModules, allBranches: false },
    { username: "neha.kulkarni", displayName: "Neha Kulkarni", email: "neha.kulkarni@horizonline-ffw.com", branch: hq, role: roleOps, modules: opsModules, allBranches: true },
    { username: "kavya.subramaniam", displayName: "Kavya Subramaniam", email: "kavya.subramaniam@horizonline-ffw.com", branch: hq, role: roleHr, modules: ["HR", "MASTERS"], allBranches: false },
    { username: "vikram.rathi", displayName: "Vikram Rathi", email: "vikram.rathi@horizonline-ffw.com", branch: hq, role: roleAdmin, modules: allModules.map((m) => m.code), allBranches: true },
    { username: "fatima.alsuwaidi", displayName: "Fatima Al Suwaidi", email: "fatima.alsuwaidi@horizonline-ffw.com", branch: dxb, role: roleOps, modules: opsModules, allBranches: false },
  ];

  const usersByUsername: Record<string, Awaited<ReturnType<typeof prisma.user.create>>> = {};
  for (const u of userSeed) {
    const user = await prisma.user.create({
      data: {
        companyId: company.id,
        defaultBranchId: u.branch.id,
        roleId: u.role.id,
        username: u.username,
        displayName: u.displayName,
        email: u.email,
        passwordHash,
        type: u.username === "admin" ? "Administrator" : "Staff",
        voucherRights: u.modules.includes("ACCOUNTS") ? "Full" : "View Only",
        canChangeBaseCompany: u.allBranches,
        lastActivityAt: d("2026-12-10T08:30:00Z"),
      },
    });
    usersByUsername[u.username] = user;
    for (const code of u.modules) {
      await prisma.userModuleAccess.create({ data: { userId: user.id, moduleId: moduleByCode[code].id } });
    }
    const accessBranches = u.allBranches ? branches : [u.branch];
    for (const b of accessBranches) {
      await prisma.userBranchAccess.create({ data: { userId: user.id, branchId: b.id } });
    }
  }
  const admin = usersByUsername["admin"];

  // -------------------------------------------------------------------------
  // Global reference masters
  // -------------------------------------------------------------------------
  const regionSeed = [
    { code: "SEA", name: "South East Asia" },
    { code: "AP", name: "Asia Pacific" },
    { code: "ME", name: "Middle East" },
    { code: "EU", name: "Europe" },
    { code: "NA", name: "North America" },
  ];
  const regions = Object.fromEntries(
    await Promise.all(regionSeed.map(async (r) => [r.code, await prisma.region.create({ data: r })] as const))
  );

  const zoneSeed = [
    { code: "SZ", name: "South Zone" },
    { code: "NZ", name: "North Zone" },
    { code: "WZ", name: "West Zone" },
    { code: "EZ", name: "East Zone" },
  ];
  const zones = Object.fromEntries(
    await Promise.all(zoneSeed.map(async (z) => [z.code, await prisma.zone.create({ data: z })] as const))
  );

  const currencySeed = [
    { code: "USD", name: "US Dollar", symbol: "$", decimalPlaces: 2, numberToBasic: "1.0000" },
    { code: "INR", name: "Indian Rupee", symbol: "₹", decimalPlaces: 2, numberToBasic: "0.0119" },
    { code: "AED", name: "UAE Dirham", symbol: "د.إ", decimalPlaces: 2, numberToBasic: "0.2723" },
    { code: "EUR", name: "Euro", symbol: "€", decimalPlaces: 2, numberToBasic: "1.0850" },
    { code: "GBP", name: "Pound Sterling", symbol: "£", decimalPlaces: 2, numberToBasic: "1.2650" },
    { code: "SGD", name: "Singapore Dollar", symbol: "S$", decimalPlaces: 2, numberToBasic: "0.7450" },
    { code: "CNY", name: "Chinese Yuan", symbol: "¥", decimalPlaces: 2, numberToBasic: "0.1380" },
  ];
  const currencies = Object.fromEntries(
    await Promise.all(currencySeed.map(async (c) => [c.code, await prisma.currency.create({ data: c })] as const))
  );
  const { USD, INR, AED, EUR, GBP, SGD, CNY } = currencies;

  const countrySeed = [
    { iso2: "IN", iso3: "IND", name: "India", dialingCode: "+91", regionCode: "AP", localCurrency: INR, awbCurrency: USD },
    { iso2: "AE", iso3: "ARE", name: "United Arab Emirates", dialingCode: "+971", regionCode: "ME", localCurrency: AED, awbCurrency: USD },
    { iso2: "US", iso3: "USA", name: "United States", dialingCode: "+1", regionCode: "NA", localCurrency: USD, awbCurrency: USD },
    { iso2: "SG", iso3: "SGP", name: "Singapore", dialingCode: "+65", regionCode: "SEA", localCurrency: SGD, awbCurrency: USD },
    { iso2: "GB", iso3: "GBR", name: "United Kingdom", dialingCode: "+44", regionCode: "EU", localCurrency: GBP, awbCurrency: USD },
    { iso2: "CN", iso3: "CHN", name: "China", dialingCode: "+86", regionCode: "AP", localCurrency: CNY, awbCurrency: USD },
    { iso2: "DE", iso3: "DEU", name: "Germany", dialingCode: "+49", regionCode: "EU", localCurrency: EUR, awbCurrency: USD },
    { iso2: "NL", iso3: "NLD", name: "Netherlands", dialingCode: "+31", regionCode: "EU", localCurrency: EUR, awbCurrency: USD },
    { iso2: "SA", iso3: "SAU", name: "Saudi Arabia", dialingCode: "+966", regionCode: "ME", localCurrency: USD, awbCurrency: USD },
    { iso2: "LK", iso3: "LKA", name: "Sri Lanka", dialingCode: "+94", regionCode: "SEA", localCurrency: USD, awbCurrency: USD },
  ];
  const countries = Object.fromEntries(
    await Promise.all(
      countrySeed.map(async (c) => [
        c.iso2,
        await prisma.country.create({
          data: {
            iso2: c.iso2,
            iso3: c.iso3,
            name: c.name,
            shortName: c.name,
            dialingCode: c.dialingCode,
            regionId: regions[c.regionCode].id,
            localCurrencyId: c.localCurrency.id,
            awbCurrencyId: c.awbCurrency.id,
          },
        }),
      ] as const)
    )
  );
  const { IN, AE, US, SG, GB, CN, DE, NL, SA, LK } = countries;

  const citySeed = [
    { name: "Mumbai", country: IN, stateCode: "MH", stateName: "Maharashtra" },
    { name: "Chennai", country: IN, stateCode: "TN", stateName: "Tamil Nadu" },
    { name: "New Delhi", country: IN, stateCode: "DL", stateName: "Delhi" },
    { name: "Dubai", country: AE, stateCode: "DU", stateName: "Dubai" },
    { name: "Abu Dhabi", country: AE, stateCode: "AZ", stateName: "Abu Dhabi" },
    { name: "New York", country: US, stateCode: "NY", stateName: "New York" },
    { name: "Los Angeles", country: US, stateCode: "CA", stateName: "California" },
    { name: "Singapore", country: SG, stateCode: null, stateName: null },
    { name: "Felixstowe", country: GB, stateCode: null, stateName: "Suffolk" },
    { name: "London", country: GB, stateCode: null, stateName: "Greater London" },
    { name: "Shanghai", country: CN, stateCode: null, stateName: "Shanghai" },
    { name: "Shenzhen", country: CN, stateCode: null, stateName: "Guangdong" },
    { name: "Hamburg", country: DE, stateCode: null, stateName: "Hamburg" },
    { name: "Rotterdam", country: NL, stateCode: null, stateName: "South Holland" },
    { name: "Jeddah", country: SA, stateCode: null, stateName: "Makkah" },
    { name: "Colombo", country: LK, stateCode: null, stateName: "Western" },
  ];
  const cities = Object.fromEntries(
    await Promise.all(
      citySeed.map(async (c) => [
        c.name,
        await prisma.city.create({ data: { name: c.name, countryId: c.country.id, stateCode: c.stateCode, stateName: c.stateName } }),
      ] as const)
    )
  );

  const containerTypeSeed = [
    { isoCode: "20GP", name: "20ft General Purpose", teu: "1.00", group: "DRY", size: "20", grossWeightKg: "30480.00", tareWeightKg: "2250.00" },
    { isoCode: "40GP", name: "40ft General Purpose", teu: "2.00", group: "DRY", size: "40", grossWeightKg: "30480.00", tareWeightKg: "3750.00" },
    { isoCode: "40HC", name: "40ft High Cube", teu: "2.00", group: "DRY", size: "40", isHighCube: true, grossWeightKg: "32500.00", tareWeightKg: "3900.00" },
    { isoCode: "20RF", name: "20ft Reefer", teu: "1.00", group: "REEFER", size: "20", grossWeightKg: "27700.00", tareWeightKg: "3080.00" },
    { isoCode: "40RF", name: "40ft Reefer High Cube", teu: "2.00", group: "REEFER", size: "40", isHighCube: true, grossWeightKg: "29500.00", tareWeightKg: "4800.00" },
    { isoCode: "20OT", name: "20ft Open Top", teu: "1.00", group: "OPEN TOP", size: "20", grossWeightKg: "30480.00", tareWeightKg: "2350.00" },
  ];
  const containerTypes = Object.fromEntries(
    await Promise.all(containerTypeSeed.map(async (c) => [c.isoCode, await prisma.containerType.create({ data: c })] as const))
  );

  const rateBasisSeed = [
    { code: "EA", name: "Each" },
    { code: "F", name: "Per Pallet" },
    { code: "CBM", name: "Per Cubic Feet" },
    { code: "KG", name: "Per Kg" },
  ];
  await prisma.rateBasis.createMany({ data: rateBasisSeed });

  const hsCodeSeed = [
    { code: "8471", name: "Automatic data processing machines", section: "XVI", chapter: "84" },
    { code: "6109", name: "T-shirts, singlets and other vests, knitted", section: "XI", chapter: "61" },
    { code: "8703", name: "Motor cars and other motor vehicles", section: "XVII", chapter: "87" },
    { code: "0303", name: "Fish, frozen", section: "I", chapter: "03" },
    { code: "3004", name: "Medicaments for therapeutic use", section: "VI", chapter: "30" },
    { code: "9403", name: "Furniture and parts thereof", section: "XX", chapter: "94" },
  ];
  await prisma.hsCode.createMany({ data: hsCodeSeed });

  const packTypeSeed = [
    { code: "BOX", name: "Boxes" },
    { code: "BAG", name: "Bags" },
    { code: "PLT", name: "Pallets" },
    { code: "BDL", name: "Bundles" },
    { code: "CTN", name: "Cartons" },
    { code: "DRM", name: "Drums" },
    { code: "ROL", name: "Rolls" },
    { code: "CRT", name: "Crates" },
  ];
  await prisma.packType.createMany({ data: packTypeSeed });

  const locationSeed = [
    { type: "SEAPORT", code: "INNSA", name: "Nhava Sheva (JNPT)", country: IN, city: "Mumbai", zone: "WZ" },
    { type: "SEAPORT", code: "INMAA", name: "Chennai Port", country: IN, city: "Chennai", zone: "SZ" },
    { type: "SEAPORT", code: "AEJEA", name: "Jebel Ali", country: AE, city: "Dubai" },
    { type: "SEAPORT", code: "AEKLF", name: "Khalifa Port", country: AE, city: "Abu Dhabi" },
    { type: "SEAPORT", code: "USNYC", name: "Port of New York/New Jersey", country: US, city: "New York" },
    { type: "SEAPORT", code: "USLAX", name: "Port of Los Angeles", country: US, city: "Los Angeles" },
    { type: "SEAPORT", code: "SGSIN", name: "Port of Singapore", country: SG, city: "Singapore" },
    { type: "SEAPORT", code: "GBFXT", name: "Port of Felixstowe", country: GB, city: "Felixstowe" },
    { type: "SEAPORT", code: "CNSHA", name: "Port of Shanghai", country: CN, city: "Shanghai" },
    { type: "SEAPORT", code: "CNSZX", name: "Port of Shenzhen", country: CN, city: "Shenzhen" },
    { type: "SEAPORT", code: "DEHAM", name: "Port of Hamburg", country: DE, city: "Hamburg" },
    { type: "SEAPORT", code: "NLRTM", name: "Port of Rotterdam", country: NL, city: "Rotterdam" },
    { type: "SEAPORT", code: "SAJED", name: "Jeddah Islamic Port", country: SA, city: "Jeddah" },
    { type: "SEAPORT", code: "LKCMB", name: "Port of Colombo", country: LK, city: "Colombo" },
    { type: "AIRPORT", code: "BOM", name: "Chhatrapati Shivaji Maharaj Intl", country: IN, city: "Mumbai", zone: "WZ" },
    { type: "AIRPORT", code: "DXB", name: "Dubai International Airport", country: AE, city: "Dubai" },
    { type: "AIRPORT", code: "JFK", name: "John F. Kennedy Intl", country: US, city: "New York" },
    { type: "AIRPORT", code: "LHR", name: "London Heathrow", country: GB, city: "London" },
    { type: "AIRPORT", code: "SIN", name: "Singapore Changi Airport", country: SG, city: "Singapore" },
    { type: "AIRPORT", code: "PVG", name: "Shanghai Pudong Intl", country: CN, city: "Shanghai" },
  ] as const;
  const locations = Object.fromEntries(
    await Promise.all(
      locationSeed.map(async (l) => [
        l.code,
        await prisma.location.create({
          data: {
            type: l.type,
            code: l.code,
            name: l.name,
            countryId: l.country.id,
            cityId: cities[l.city].id,
            zoneId: "zone" in l && l.zone ? zones[l.zone].id : undefined,
          },
        }),
      ] as const)
    )
  );
  const { INNSA, INMAA, AEJEA, AEKLF, USNYC, USLAX, SGSIN, GBFXT, CNSHA, CNSZX, DEHAM, NLRTM, SAJED, LKCMB, BOM, DXB, JFK, LHR, SIN, PVG } = locations;

  // -------------------------------------------------------------------------
  // Company-scoped simple masters
  // -------------------------------------------------------------------------
  const divisionSeed = [
    { code: "FF", name: "Freight Forwarding" },
    { code: "WH", name: "Warehouse" },
    { code: "CFS", name: "Container Freight Station" },
  ];
  const divisions = Object.fromEntries(
    await Promise.all(divisionSeed.map(async (dv) => [dv.code, await prisma.division.create({ data: { companyId: company.id, ...dv } })] as const))
  );

  const designationSeed = ["Manager", "Chairman", "HR Executive", "Admin", "Operations Executive", "Accounts Executive", "Sales Executive", "Customer Service Executive"];
  await prisma.designation.createMany({ data: designationSeed.map((name) => ({ companyId: company.id, name })) });

  const categoryMasterSeed = [
    { code: "ORG_AGT", name: "Origin Agent" },
    { code: "DEL_AGT", name: "Delivery Agent" },
    { code: "SHPR", name: "Shipper" },
    { code: "CNE", name: "Consignee" },
    { code: "CAR", name: "Carrier" },
    { code: "CHA", name: "Customs House Agent" },
    { code: "TRN", name: "Transporter" },
    { code: "BNK", name: "Bank" },
    { code: "WH", name: "Warehouse" },
    { code: "BRK", name: "Broker" },
  ];
  await prisma.categoryMaster.createMany({ data: categoryMasterSeed.map((c) => ({ companyId: company.id, ...c })) });

  const orgGroupSeed = [
    { code: "ATL_GRP", name: "ATL Group", type: "Corporate" },
    { code: "HRZ_HLD", name: "Horizon Holdings", type: "Corporate" },
    { code: "GSA_GRP", name: "Global Shipping Alliance", type: "Alliance" },
  ];
  const orgGroups = Object.fromEntries(
    await Promise.all(orgGroupSeed.map(async (g) => [g.code, await prisma.organizationGroup.create({ data: { companyId: company.id, ...g } })] as const))
  );

  const activityMasterSeed = [
    { code: "ECR", name: "Export Cargo Receipt" },
    { code: "ECL", name: "Export Container Loading" },
    { code: "ICU", name: "Import Container Unloading" },
    { code: "ICD", name: "Import Cargo Delivery" },
    { code: "CRT", name: "Carting" },
    { code: "CUS", name: "Customs Examination" },
  ];
  await prisma.activityMaster.createMany({ data: activityMasterSeed.map((a) => ({ companyId: company.id, ...a })) });

  const salesCallActivitySeed = ["Cold Call", "Follow-up Visit", "Demo Presentation", "Contract Negotiation", "Renewal Discussion", "Site Visit"];
  await prisma.salesCallActivity.createMany({ data: salesCallActivitySeed.map((displayName) => ({ companyId: company.id, displayName })) });

  const ediFormatSeed = [
    { code: "AGENT100", name: "Agent EDI File 100", country: null },
    { code: "AGENT110", name: "Agent EDI File 110", country: null },
    { code: "AGENT120", name: "Agent EDI File 120", country: null },
    { code: "AGENT130", name: "Agent EDI File 130", country: null },
    { code: "IAL_INDIA", name: "CCTL IAL EDI - India", country: "India" },
    { code: "CCN_FWB_FHL", name: "CCN FWB/FHL EDI", country: "Singapore" },
    { code: "CGM", name: "CGM EDI", country: null },
  ];
  const ediFormats = Object.fromEntries(
    await Promise.all(ediFormatSeed.map(async (f) => [f.code, await prisma.ediFormat.create({ data: { companyId: company.id, ...f } })] as const))
  );

  const clauseMasterSeed = [
    { name: "Freight Prepaid", type: "CLAUSE" as const, text: "Freight charges have been prepaid at origin." },
    { name: "Freight Collect", type: "CLAUSE" as const, text: "Freight charges are to be collected at destination." },
    { name: "Not Negotiable Unless Consigned To Order", type: "CLAUSE" as const, text: "This Bill of Lading is not negotiable unless consigned to order." },
    { name: "Shipped On Board", type: "STAMP" as const, text: "SHIPPED ON BOARD", stampIdentifier: "SOB-01" },
    { name: "General Average", type: "PROVISION" as const, text: "General average shall be adjusted, stated and settled according to York-Antwerp Rules 1994." },
  ];
  const clauses = Object.fromEntries(
    await Promise.all(
      clauseMasterSeed.map(async (c) => [c.name, await prisma.clauseMaster.create({ data: { companyId: company.id, name: c.name, type: c.type, text: c.text, stampIdentifier: (c as { stampIdentifier?: string }).stampIdentifier } })] as const)
    )
  );

  console.log("Platform + masters seeded.");

  // -------------------------------------------------------------------------
  // Organizations
  // -------------------------------------------------------------------------
  type OrgSeed = {
    code: string;
    name: string;
    primaryType: string;
    categories: string[];
    country: typeof IN;
    city: string;
    line1: string;
    pinCode?: string;
    gstin?: string;
    contacts: { name: string; designation: string; email: string; mobile: string; isPrimary?: boolean }[];
    phone: string;
    email: string;
    group?: string;
    creditDays?: number;
    creditLimit?: string;
  };

  const orgSeed: OrgSeed[] = [
    {
      code: "ACME", name: "Acme Global Traders", primaryType: "Importer/Exporter", categories: ["CLIENT"],
      country: IN, city: "Mumbai", line1: "Plot 12, MIDC Industrial Area, Andheri East", pinCode: "400093", gstin: "27AACCA1234F1Z5",
      contacts: [{ name: "Rahul Shah", designation: "Logistics Manager", email: "rahul.shah@acmeglobal.example", mobile: "+91 98200 11223", isPrimary: true }],
      phone: "+91 22 4022 1100", email: "ops@acmeglobal.example", group: "HRZ_HLD", creditDays: 30, creditLimit: "5000000.00",
    },
    {
      code: "ZENITH", name: "Zenith Apparels Pvt Ltd", primaryType: "Exporter", categories: ["CLIENT", "SHIPPER"],
      country: IN, city: "Chennai", line1: "SIPCOT Industrial Estate, Gummidipoondi", pinCode: "601201", gstin: "33AAFCZ5678K1Z2",
      contacts: [{ name: "Lakshmi Narayanan", designation: "Export Manager", email: "lakshmi.n@zenithapparels.example", mobile: "+91 98410 33445", isPrimary: true }],
      phone: "+91 44 2745 6600", email: "export@zenithapparels.example", creditDays: 45, creditLimit: "3500000.00",
    },
    {
      code: "BLUEWAVE", name: "Bluewave Electronics LLC", primaryType: "Importer", categories: ["CLIENT", "CONSIGNEE"],
      country: AE, city: "Dubai", line1: "Warehouse 14, Jebel Ali Free Zone (JAFZA)", gstin: undefined,
      contacts: [{ name: "Omar Al Farsi", designation: "Procurement Head", email: "omar.alfarsi@bluewave-electronics.example", mobile: "+971 50 123 4567", isPrimary: true }],
      phone: "+971 4 881 2200", email: "info@bluewave-electronics.example", creditDays: 30, creditLimit: "250000.00",
    },
    {
      code: "OMIND", name: "Om Industries", primaryType: "Manufacturer/Exporter", categories: ["CLIENT", "SHIPPER"],
      country: IN, city: "Mumbai", line1: "Plot 45, TTC Industrial Area, Thane-Belapur Road", pinCode: "400710", gstin: "27AABCO9988L1Z3",
      contacts: [{ name: "Sanjay Kulkarni", designation: "Director - Operations", email: "sanjay.kulkarni@omindustries.example", mobile: "+91 98230 55667", isPrimary: true }],
      phone: "+91 22 2761 3300", email: "sales@omindustries.example", creditDays: 15, creditLimit: "1200000.00",
    },
    {
      code: "PACRIM", name: "Pacific Rim Traders Inc", primaryType: "Importer", categories: ["CLIENT", "CONSIGNEE"],
      country: US, city: "Los Angeles", line1: "4500 Harbor Blvd, Suite 220",
      contacts: [{ name: "Michael Chen", designation: "Supply Chain Director", email: "michael.chen@pacrimtraders.example", mobile: "+1 310 555 0192", isPrimary: true }],
      phone: "+1 310 555 0100", email: "logistics@pacrimtraders.example", creditDays: 30, creditLimit: "180000.00",
    },
    {
      code: "ALNOOR", name: "Al Noor Foodstuff Trading LLC", primaryType: "Importer/Distributor", categories: ["CLIENT", "CONSIGNEE"],
      country: AE, city: "Dubai", line1: "Al Qusais Industrial Area 5, Warehouse 7",
      contacts: [{ name: "Yousef Al Mansoori", designation: "General Manager", email: "yousef.almansoori@alnoorfoods.example", mobile: "+971 55 987 6543", isPrimary: true }],
      phone: "+971 4 267 9900", email: "trade@alnoorfoods.example", creditDays: 30, creditLimit: "220000.00",
    },
    {
      code: "MAERSK", name: "Maersk Line A/S", primaryType: "Shipping Line", categories: ["CARRIER"],
      country: SG, city: "Singapore", line1: "7 Straits View, Marina One East Tower",
      contacts: [{ name: "Jonas Wick", designation: "Regional Booking Manager", email: "jonas.wick@maersk.example", mobile: "+65 6555 0101", isPrimary: true }],
      phone: "+65 6555 0100", email: "bookings.sg@maersk.example", group: "GSA_GRP",
    },
    {
      code: "CMACGM", name: "CMA CGM Agencies India Pvt Ltd", primaryType: "Carrier Agent", categories: ["CARRIER_AGENT"],
      country: IN, city: "Mumbai", line1: "CMA CGM House, Nariman Point", pinCode: "400021",
      contacts: [{ name: "Deepak Iyer", designation: "Branch Manager", email: "deepak.iyer@cmacgm-agencies.example", mobile: "+91 98200 77889", isPrimary: true }],
      phone: "+91 22 6655 4400", email: "mumbai@cmacgm-agencies.example",
    },
    {
      code: "MSC", name: "Mediterranean Shipping Company S.A.", primaryType: "Shipping Line", categories: ["CARRIER"],
      country: SG, city: "Singapore", line1: "460 Alexandra Road, PSA Building",
      contacts: [{ name: "Elena Rossi", designation: "Trade Manager", email: "elena.rossi@msc.example", mobile: "+65 6555 0210", isPrimary: true }],
      phone: "+65 6555 0200", email: "sg.bookings@msc.example",
    },
    {
      code: "EMIRATES", name: "Emirates SkyCargo", primaryType: "Airline", categories: ["AIRLINE"],
      country: AE, city: "Dubai", line1: "Emirates Group HQ, Airport Road, Garhoud",
      contacts: [{ name: "Fatima Al Zaabi", designation: "Cargo Sales Manager", email: "fatima.alzaabi@emiratesskycargo.example", mobile: "+971 50 445 6677", isPrimary: true }],
      phone: "+971 4 214 4444", email: "cargo.dxb@emiratesskycargo.example",
    },
    {
      code: "SIACARGO", name: "Singapore Airlines Cargo", primaryType: "Airline", categories: ["AIRLINE"],
      country: SG, city: "Singapore", line1: "Airline House, 25 Airline Road",
      contacts: [{ name: "Wei Ling Tan", designation: "Cargo Sales Manager", email: "weiling.tan@siacargo.example", mobile: "+65 6555 0330", isPrimary: true }],
      phone: "+65 6555 0300", email: "cargo.sin@siacargo.example",
    },
    {
      code: "LOTUS", name: "Lotus Clearing & Forwarding Agency", primaryType: "Customs House Agent", categories: ["CLEARING_AGENT"],
      country: IN, city: "Mumbai", line1: "203, Shipping House, Ballard Estate", pinCode: "400001", gstin: "27AADFL4455M1Z8",
      contacts: [{ name: "Ramesh Pillai", designation: "Proprietor", email: "ramesh.pillai@lotuscha.example", mobile: "+91 98200 44556", isPrimary: true }],
      phone: "+91 22 2261 8800", email: "docs@lotuscha.example",
    },
    {
      code: "SPEEDWAY", name: "Speedway Logistics & Transport Pvt Ltd", primaryType: "Transporter", categories: ["TRANSPORTER"],
      country: IN, city: "Mumbai", line1: "Gala 8, Kalher Industrial Estate, Bhiwandi", pinCode: "421302", gstin: "27AAECS7766N1Z1",
      contacts: [{ name: "Vinod Chavan", designation: "Fleet Manager", email: "vinod.chavan@speedwaylogistics.example", mobile: "+91 98700 99887", isPrimary: true }],
      phone: "+91 22 2552 1122", email: "dispatch@speedwaylogistics.example",
    },
    {
      code: "GULFSHIP", name: "Gulf Shipping Agencies LLC", primaryType: "Origin/Delivery Agent", categories: ["ORIGIN_AGENT", "DELIVERY_AGENT"],
      country: AE, city: "Dubai", line1: "Port Saeed, Al Maktoum Road, Office 302",
      contacts: [{ name: "Khalid Hamdan", designation: "Operations Manager", email: "khalid.hamdan@gulfshipping.example", mobile: "+971 50 334 5566", isPrimary: true }],
      phone: "+971 4 294 5500", email: "ops@gulfshipping.example",
    },
    {
      code: "HDFC", name: "HDFC Bank Ltd", primaryType: "Bank", categories: ["BANK"],
      country: IN, city: "Mumbai", line1: "HDFC Bank House, Senapati Bapat Marg, Lower Parel", pinCode: "400013",
      contacts: [{ name: "Anita Desai", designation: "Relationship Manager - Trade Finance", email: "anita.desai@hdfcbank.example", mobile: "+91 98200 66778", isPrimary: true }],
      phone: "+91 22 6652 1000", email: "tradefinance.mumbai@hdfcbank.example",
    },
    {
      code: "SILKROAD", name: "Silk Road Freight Co Ltd", primaryType: "Co-Loader/Forwarder", categories: ["FORWARDER", "CO_LOADER"],
      country: CN, city: "Shanghai", line1: "88 Century Avenue, Pudong New District",
      contacts: [{ name: "Li Wei", designation: "Overseas Sales Manager", email: "li.wei@silkroadfreight.example", mobile: "+86 138 0013 8000", isPrimary: true }],
      phone: "+86 21 6888 9900", email: "overseas@silkroadfreight.example",
    },
  ];

  const orgs: Record<string, Awaited<ReturnType<typeof prisma.organization.create>>> = {};
  for (const o of orgSeed) {
    const org = await prisma.organization.create({
      data: {
        companyId: company.id,
        code: o.code,
        name: o.name,
        primaryType: o.primaryType,
        phone: o.phone,
        email: o.email,
        countryId: o.country.id,
        cityId: cities[o.city].id,
        organizationGroupId: o.group ? orgGroups[o.group].id : undefined,
        creditDays: o.creditDays,
        creditLimit: o.creditLimit,
        categories: { create: o.categories.map((category) => ({ category: category as never })) },
        addresses: { create: [{ type: "PRIMARY", line1: o.line1, countryId: o.country.id, cityId: cities[o.city].id, pinCode: o.pinCode, gstin: o.gstin }] },
        contacts: { create: o.contacts },
      },
    });
    orgs[o.code] = org;
    await prisma.organizationAccount.create({
      data: {
        organizationId: org.id,
        branchId: hq.id,
        currencyId: USD.id,
        coaCode: `AR-${o.code}-USD`,
        creditTerms: o.creditDays ? { create: { creditDays: o.creditDays, creditLimit: o.creditLimit } } : undefined,
      },
    });
    if (o.country.id === IN.id) {
      await prisma.organizationAccount.create({ data: { organizationId: org.id, branchId: hq.id, currencyId: INR.id, coaCode: `AR-${o.code}-INR` } });
    }
  }

  console.log(`Seeded ${Object.keys(orgs).length} organizations.`);

  // -------------------------------------------------------------------------
  // Exchange rates
  // -------------------------------------------------------------------------
  const rateDates = ["2026-12-01", "2026-12-05", "2026-12-10"];
  const rateTable: Record<string, string> = { USD: "83.4500", AED: "22.7200", EUR: "88.1000", GBP: "105.8000", SGD: "61.9000", CNY: "11.4500" };
  for (const dateStr of rateDates) {
    for (const [code, base] of Object.entries(rateTable)) {
      const drift = (Math.random() - 0.5) * 0.5;
      await prisma.exchangeRate.create({
        data: { companyId: company.id, currencyId: currencies[code].id, rateDate: d(dateStr), rateToBase: (parseFloat(base) + drift).toFixed(4), source: "RBI Reference Rate" },
      });
    }
  }

  // -------------------------------------------------------------------------
  // Commodities, charge masters, charge templates
  // -------------------------------------------------------------------------
  const commoditySeed = [
    { description: "General Cargo", hsCode: "9999.00", category: "General" },
    { description: "Readymade Garments", hsCode: "6109", category: "Textiles" },
    { description: "Consumer Electronics", hsCode: "8471", category: "Electronics" },
    { description: "Auto Spare Parts", hsCode: "8708", category: "Automotive" },
    { description: "Frozen Seafood", hsCode: "0303", category: "Perishables", isPerishable: true, reeferMinTemp: "-18.00", reeferMaxTemp: "-18.00" },
    { description: "Pharmaceuticals", hsCode: "3004", category: "Pharma" },
    { description: "Industrial Machinery", hsCode: "8479", category: "Machinery" },
    { description: "Textile Fabrics", hsCode: "5208", category: "Textiles" },
    { description: "Wooden Furniture", hsCode: "9403", category: "Furniture", isTimber: true },
    { description: "Industrial Chemicals", hsCode: "2902", category: "Chemicals", isHazardous: true, isFlammable: true },
  ];
  const commodities = Object.fromEntries(
    await Promise.all(commoditySeed.map(async (c) => [c.description, await prisma.commodity.create({ data: { companyId: company.id, ...c } })] as const))
  );

  const chargeMasterSeed = [
    { code: "OFR", name: "Ocean Freight", basis: "PER_CONTAINER" as const },
    { code: "THC", name: "Terminal Handling Charges", basis: "PER_CONTAINER" as const },
    { code: "BL", name: "Bill of Lading Fee", basis: "FLAT" as const },
    { code: "DOC", name: "Documentation Fee", basis: "FLAT" as const },
    { code: "CFS", name: "CFS Handling Charges", basis: "PER_CBM" as const },
    { code: "CUS", name: "Customs Clearance Charges", basis: "FLAT" as const },
    { code: "TRK", name: "Trucking / Haulage Charges", basis: "PER_CONTAINER" as const },
    { code: "INS", name: "Insurance Premium", basis: "PERCENTAGE" as const },
    { code: "ISPS", name: "ISPS Charges", basis: "PER_CONTAINER" as const },
    { code: "SEAL", name: "Seal Fee", basis: "PER_CONTAINER" as const },
    { code: "AMS", name: "AMS / ENS Filing Fee", basis: "FLAT" as const },
    { code: "FUM", name: "Fumigation Charges", basis: "PER_CONTAINER" as const },
    { code: "AWF", name: "Air Freight", basis: "PER_KG" as const },
    { code: "FSC", name: "Fuel Surcharge", basis: "PER_KG" as const },
  ];
  const chargeMasters = Object.fromEntries(
    await Promise.all(chargeMasterSeed.map(async (c) => [c.code, await prisma.chargeMaster.create({ data: { companyId: company.id, code: c.code, name: c.name, basis: c.basis, defaultCurrencyId: USD.id } })] as const))
  );

  const templateExport = await prisma.chargeTemplate.create({ data: { companyId: company.id, branchId: hq.id, name: "Sea Export FCL Standard", clientOrgId: orgs.ACME.id } });
  for (const [code, sale, cost] of [["OFR", "1450.00", "1250.00"], ["THC", "180.00", "150.00"], ["BL", "60.00", "40.00"], ["DOC", "45.00", "25.00"]] as const) {
    await prisma.chargeTemplateLine.create({ data: { chargeTemplateId: templateExport.id, chargeMasterId: chargeMasters[code].id, currencyId: USD.id, qty: "1.00", saleRate: sale, costRate: cost } });
  }
  const templateImport = await prisma.chargeTemplate.create({ data: { companyId: company.id, branchId: dxb.id, name: "Sea Import FCL Standard", clientOrgId: orgs.ALNOOR.id } });
  for (const [code, sale, cost] of [["THC", "190.00", "160.00"], ["CUS", "120.00", "80.00"], ["TRK", "350.00", "280.00"], ["DOC", "45.00", "25.00"]] as const) {
    await prisma.chargeTemplateLine.create({ data: { chargeTemplateId: templateImport.id, chargeMasterId: chargeMasters[code].id, currencyId: AED.id, qty: "1.00", saleRate: sale, costRate: cost } });
  }

  // -------------------------------------------------------------------------
  // Vessels & voyages
  // -------------------------------------------------------------------------
  const vesselSeed = [
    { name: "MSC AURORA", imoNumber: "9876543", flag: "Panama", owner: "MSC Mediterranean Shipping Company S.A.", builtOnYear: 2018 },
    { name: "MAERSK DETROIT", imoNumber: "9456123", flag: "Denmark", owner: "Maersk Line A/S", builtOnYear: 2016 },
    { name: "CMA CGM OTELLO", imoNumber: "9398765", flag: "France", owner: "CMA CGM S.A.", builtOnYear: 2015 },
    { name: "EVER GIVEN", imoNumber: "9811000", flag: "Panama", owner: "Evergreen Marine", builtOnYear: 2018 },
    { name: "COSCO SHIPPING UNIVERSE", imoNumber: "9795749", flag: "Hong Kong", owner: "COSCO Shipping Lines", builtOnYear: 2017 },
  ];
  const vessels = Object.fromEntries(
    await Promise.all(vesselSeed.map(async (v) => [v.name, await prisma.vessel.create({ data: { companyId: company.id, ...v } })] as const))
  );

  const voyageSeed = [
    { vessel: "MSC AURORA", voyageNo: "026W", pol: INNSA, pod: AEJEA, etd: "2026-12-05", eta: "2026-12-12" },
    { vessel: "MSC AURORA", voyageNo: "031W", pol: AEJEA, pod: INNSA, etd: "2026-12-20", eta: "2026-12-27" },
    { vessel: "MAERSK DETROIT", voyageNo: "408E", pol: CNSHA, pod: USLAX, etd: "2026-12-02", eta: "2026-12-18" },
    { vessel: "MAERSK DETROIT", voyageNo: "412E", pol: USLAX, pod: CNSHA, etd: "2026-12-22", eta: "2027-01-07" },
    { vessel: "CMA CGM OTELLO", voyageNo: "117N", pol: INMAA, pod: GBFXT, etd: "2026-12-08", eta: "2026-12-30" },
    { vessel: "CMA CGM OTELLO", voyageNo: "121N", pol: GBFXT, pod: INMAA, etd: "2027-01-05", eta: "2027-01-27" },
    { vessel: "EVER GIVEN", voyageNo: "0EH3W", pol: NLRTM, pod: AEJEA, etd: "2026-12-04", eta: "2026-12-16" },
    { vessel: "EVER GIVEN", voyageNo: "0EJ1E", pol: AEJEA, pod: NLRTM, etd: "2026-12-24", eta: "2027-01-05" },
    { vessel: "COSCO SHIPPING UNIVERSE", voyageNo: "045S", pol: CNSZX, pod: SAJED, etd: "2026-12-06", eta: "2026-12-21" },
    { vessel: "COSCO SHIPPING UNIVERSE", voyageNo: "049S", pol: SAJED, pod: CNSZX, etd: "2026-12-26", eta: "2027-01-10" },
  ] as const;
  const voyages: Record<string, Awaited<ReturnType<typeof prisma.voyage.create>>> = {};
  for (const v of voyageSeed) {
    voyages[`${v.vessel}-${v.voyageNo}`] = await prisma.voyage.create({
      data: { vesselId: vessels[v.vessel].id, voyageNo: v.voyageNo, polId: v.pol.id, podId: v.pod.id, etd: d(v.etd), eta: d(v.eta) },
    });
  }

  // -------------------------------------------------------------------------
  // Chart of accounts
  // -------------------------------------------------------------------------
  const coaSeed: { code: string; name: string; type: "ASSET" | "LIABILITY" | "INCOME" | "EXPENSE" | "EQUITY"; group?: string }[] = [
    { code: "AR", name: "Accounts Receivable", type: "ASSET", group: "Current Assets" },
    { code: "AP", name: "Accounts Payable", type: "LIABILITY", group: "Current Liabilities" },
    { code: "SALES", name: "Sales Revenue", type: "INCOME", group: "Operating Income" },
    { code: "COGS", name: "Cost of Services", type: "EXPENSE", group: "Direct Costs" },
    { code: "CASH", name: "Cash in Hand", type: "ASSET", group: "Current Assets" },
    { code: "BANK", name: "Bank - HDFC Current A/c", type: "ASSET", group: "Current Assets" },
    { code: "DUTIES", name: "Duties & Taxes Payable", type: "LIABILITY", group: "Current Liabilities" },
    { code: "GST", name: "GST Payable", type: "LIABILITY", group: "Current Liabilities" },
    { code: "FOREX", name: "Foreign Exchange Gain/Loss", type: "INCOME", group: "Other Income" },
    { code: "CREDITORS", name: "Sundry Creditors", type: "LIABILITY", group: "Current Liabilities" },
  ];
  const coa = Object.fromEntries(
    await Promise.all(coaSeed.map(async (c) => [c.code, await prisma.chartOfAccount.create({ data: { companyId: company.id, ...c } })] as const))
  );

  console.log("Financial + shipping masters seeded.");

  // -------------------------------------------------------------------------
  // Container inventory & storage slabs
  // -------------------------------------------------------------------------
  const containerInventorySeed = [
    { containerNo: "MSCU7283915", type: "40HC", status: "AVAILABLE", lease: "LEASE" as const, org: "MAERSK" },
    { containerNo: "MSCU7284021", type: "40HC", status: "ON HIRE", lease: "LEASE" as const, org: "MAERSK" },
    { containerNo: "MSKU5566778", type: "20GP", status: "AVAILABLE", lease: "OWN" as const },
    { containerNo: "MSKU5566912", type: "40GP", status: "ON HIRE", lease: "OWN" as const },
    { containerNo: "CMAU4455667", type: "40HC", status: "AVAILABLE", lease: "LEASE" as const, org: "CMACGM" },
    { containerNo: "CMAU4455889", type: "20RF", status: "OFF HIRE", lease: "LEASE" as const, org: "CMACGM" },
    { containerNo: "COSU9988776", type: "40RF", status: "AVAILABLE", lease: "LEASE" as const, org: "MSC" },
    { containerNo: "EGHU3344556", type: "20OT", status: "ON HIRE", lease: "OWN" as const },
    { containerNo: "HLXU2233445", type: "40GP", status: "AVAILABLE", lease: "LEASE" as const, org: "MSC" },
    { containerNo: "TCLU1122334", type: "20GP", status: "ON REPAIR", lease: "OWN" as const },
  ];
  for (const c of containerInventorySeed) {
    await prisma.containerInventory.create({
      data: {
        companyId: company.id,
        containerNo: c.containerNo,
        containerTypeId: containerTypes[c.type].id,
        containerStatus: c.status,
        leaseOwnType: c.lease,
        leaseOrganizationId: c.org ? orgs[c.org].id : undefined,
        onHireDate: c.status === "ON HIRE" ? d("2026-11-01") : undefined,
        onHireLocation: c.status === "ON HIRE" ? "Nhava Sheva (JNPT)" : undefined,
        tareWeightKg: containerTypeSeed.find((ct) => ct.isoCode === c.type)?.tareWeightKg,
        currencyId: c.org ? USD.id : undefined,
        leaseAmount: c.org ? "850.00" : undefined,
      },
    });
  }

  const storageSlabSeed = [
    { org: "ACME", department: "SEA_EXPORT_FCL" as const, fromDay: 1, toDay: 7, saleRate: "0.00" },
    { org: "ACME", department: "SEA_EXPORT_FCL" as const, fromDay: 8, toDay: 15, saleRate: "25.00" },
    { org: "ALNOOR", department: "SEA_IMPORT_FCL" as const, fromDay: 1, toDay: 5, saleRate: "0.00" },
    { org: "ALNOOR", department: "SEA_IMPORT_FCL" as const, fromDay: 6, toDay: 20, saleRate: "40.00" },
    { department: "LCL_EXPORT" as const, fromDay: 1, toDay: 10, saleRate: "15.00" },
  ];
  for (const s of storageSlabSeed) {
    await prisma.storageSlab.create({
      data: {
        companyId: company.id, branchId: hq.id, department: s.department, organizationId: s.org ? orgs[s.org].id : undefined,
        effectiveDate: d("2026-01-01"), expiryDate: d("2026-12-31"), chargeMasterId: chargeMasters.CFS.id,
        unit: "Per Container Per Day", saleCurrencyId: USD.id, fromDay: s.fromDay, toDay: s.toDay, saleRate: s.saleRate, saleMinimum: "0.00",
      },
    });
  }

  // -------------------------------------------------------------------------
  // Online tariffs & port clause maps
  // -------------------------------------------------------------------------
  const tariffSeed = [
    { dept: "SEA_EXPORT_FCL" as const, org: "ACME", origin: INNSA, dest: AEJEA, unit: "40HC", sale: "1550.00" },
    { dept: "SEA_EXPORT_FCL" as const, org: "ZENITH", origin: INMAA, dest: GBFXT, unit: "40GP", sale: "2100.00" },
    { dept: "SEA_IMPORT_FCL" as const, org: "ALNOOR", origin: NLRTM, dest: AEJEA, unit: "40HC", sale: "1750.00" },
    { dept: "SEA_IMPORT_FCL" as const, org: "BLUEWAVE", origin: CNSHA, dest: AEJEA, unit: "40GP", sale: "900.00" },
    { dept: "AIR_EXPORT" as const, org: "ACME", origin: BOM, dest: DXB, unit: "Per Kg", sale: "2.85" },
    { dept: "AIR_IMPORT" as const, org: "BLUEWAVE", origin: PVG, dest: DXB, unit: "Per Kg", sale: "3.10" },
    { dept: "LCL_EXPORT" as const, org: "ZENITH", origin: INMAA, dest: GBFXT, unit: "Per CBM", sale: "65.00" },
    { dept: "LCL_IMPORT" as const, org: "ALNOOR", origin: NLRTM, dest: AEJEA, unit: "Per CBM", sale: "58.00" },
  ];
  for (const [i, t] of tariffSeed.entries()) {
    await prisma.onlineTariff.create({
      data: {
        companyId: company.id, branchId: hq.id, department: t.dept, orgId: orgs[t.org].id, lineNo: String(i + 1),
        description: `${t.dept.replace(/_/g, " ")} standing rate`, unit: t.unit, qtyFrom: "1.00", qtyTo: "999.00",
        originId: t.origin.id, destinationId: t.dest.id, sale: t.sale, saleMin: t.sale, saleMax: t.sale,
      },
    });
  }

  await prisma.portClauseMap.create({ data: { companyId: company.id, clauseId: clauses["Freight Prepaid"].id, portId: INNSA.id } });
  await prisma.portClauseMap.create({ data: { companyId: company.id, clauseId: clauses["Freight Collect"].id, portId: AEJEA.id } });
  await prisma.portClauseMap.create({ data: { companyId: company.id, clauseId: clauses["Shipped On Board"].id, portId: CNSHA.id } });
  await prisma.portClauseMap.create({ data: { companyId: company.id, clauseId: clauses["General Average"].id, portId: NLRTM.id } });

  console.log("Tariffs, inventory & port clauses seeded.");

  // -------------------------------------------------------------------------
  // Bookings (Enquiry -> Shipment -> Job) across departments
  // -------------------------------------------------------------------------
  type BookingSeed = {
    key: string;
    department: "AIR_EXPORT" | "AIR_IMPORT" | "LCL_EXPORT" | "LCL_IMPORT" | "SEA_EXPORT_FCL" | "SEA_IMPORT_FCL" | "TRANSPORTATION";
    enquiryNo: string;
    enquiryDate: string;
    enquiryStatus: "PENDING" | "APPROVED" | "BUDGETARY" | "CONFIRMED" | "FLOATED" | "QUOTED" | "CANCELLED" | "LOST";
    client: string;
    carrier?: string;
    carrierAgent?: string;
    por?: typeof INNSA;
    pol?: typeof INNSA;
    pod?: typeof INNSA;
    placeOfDelivery?: typeof INNSA;
    incoTerm?: string;
    serviceType?: string;
    voyageKey?: string;
    shipmentNo?: string;
    shipmentDate?: string;
    shipmentStatus?: string;
    blStatus?: "CREATED" | "DRAFT" | "ORIGINAL" | "SURRENDERED" | "TELEX";
    hblNo?: string;
    jobNo?: string;
    jobDate?: string;
    jobStatus?: string;
    operationalStatus?: string;
    mblNo?: string;
    commodity: string;
    grossWeight: string;
    volume: string;
    plannedNoOfContainers?: number;
    plannedContainerType?: string;
    salesPerson: string;
    pricingCoordinator?: string;
    salesCoordinator?: string;
    remarks?: string;
  };

  const bookingSeed: BookingSeed[] = [
    {
      key: "B1", department: "SEA_EXPORT_FCL", enquiryNo: "ENQ/2026/0001", enquiryDate: "2026-11-15", enquiryStatus: "CONFIRMED",
      client: "ACME", carrier: "MAERSK", carrierAgent: "CMACGM", por: INNSA, pol: INNSA, pod: AEJEA, placeOfDelivery: AEJEA,
      incoTerm: "FOB", serviceType: "CY-CY", voyageKey: "MSC AURORA-026W",
      shipmentNo: "SHP/2026/0001", shipmentDate: "2026-12-01", shipmentStatus: "Shipped", blStatus: "ORIGINAL", hblNo: "HRZN2026HBL0001",
      jobNo: "JOB/2026/0001", jobDate: "2026-12-02", jobStatus: "Active", operationalStatus: "SHIPMENT_ONBOARD", mblNo: "MSCUMB2026001",
      commodity: "Consumer Electronics", grossWeight: "18500.00", volume: "58.400", plannedNoOfContainers: 2, plannedContainerType: "40HC",
      salesPerson: "rohan.deshpande", pricingCoordinator: "neha.kulkarni", salesCoordinator: "priya.nair",
      remarks: "Regular weekly FCL export for Acme Global Traders to Jebel Ali.",
    },
    {
      key: "B2", department: "SEA_EXPORT_FCL", enquiryNo: "ENQ/2026/0002", enquiryDate: "2026-11-20", enquiryStatus: "CONFIRMED",
      client: "OMIND", carrier: "EVER GIVEN" as never, carrierAgent: "LOTUS", por: INNSA, pol: INNSA, pod: NLRTM, placeOfDelivery: NLRTM,
      incoTerm: "CIF", serviceType: "CY-CY", voyageKey: "EVER GIVEN-0EH3W",
      shipmentNo: "SHP/2026/0002", shipmentDate: "2026-12-04", shipmentStatus: "Shipped", blStatus: "TELEX", hblNo: "HRZN2026HBL0002",
      jobNo: "JOB/2026/0002", jobDate: "2026-12-05", jobStatus: "Active", operationalStatus: "CUSTOMS_COMPLETED", mblNo: "EGMB2026002",
      commodity: "Industrial Machinery", grossWeight: "24200.00", volume: "61.200", plannedNoOfContainers: 2, plannedContainerType: "40GP",
      salesPerson: "rohan.deshpande", pricingCoordinator: "neha.kulkarni", salesCoordinator: "priya.nair",
      remarks: "Machinery export to Rotterdam, customs clearance already completed.",
    },
    {
      key: "B3", department: "SEA_IMPORT_FCL", enquiryNo: "ENQ/2026/0003", enquiryDate: "2026-11-10", enquiryStatus: "CONFIRMED",
      client: "BLUEWAVE", carrier: "MAERSK", carrierAgent: "GULFSHIP", pol: CNSHA, pod: AEJEA, placeOfDelivery: AEJEA,
      incoTerm: "CFR", serviceType: "CY-CY", voyageKey: "MAERSK DETROIT-408E",
      shipmentNo: "SHP/2026/0003", shipmentDate: "2026-11-28", shipmentStatus: "Arrived", blStatus: "SURRENDERED", hblNo: "HRZN2026HBL0003",
      jobNo: "JOB/2026/0003", jobDate: "2026-12-03", jobStatus: "Active", operationalStatus: "OUT_FOR_DELIVERY", mblNo: "MAEUMB2026003",
      commodity: "Consumer Electronics", grossWeight: "15800.00", volume: "48.100", plannedNoOfContainers: 1, plannedContainerType: "40GP",
      salesPerson: "neha.kulkarni", pricingCoordinator: "neha.kulkarni", salesCoordinator: "fatima.alsuwaidi",
      remarks: "Electronics import, DO released, out for delivery to JAFZA warehouse.",
    },
    {
      key: "B4", department: "SEA_IMPORT_FCL", enquiryNo: "ENQ/2026/0004", enquiryDate: "2026-11-18", enquiryStatus: "APPROVED",
      client: "PACRIM", carrier: "MAERSK", pol: CNSHA, pod: USLAX, placeOfDelivery: USLAX,
      incoTerm: "FOB", serviceType: "CY-CY", voyageKey: "MAERSK DETROIT-408E",
      shipmentNo: "SHP/2026/0004", shipmentDate: "2026-12-02", shipmentStatus: "In Transit", blStatus: "ORIGINAL", hblNo: "HRZN2026HBL0004",
      commodity: "Auto Spare Parts", grossWeight: "21000.00", volume: "55.000", plannedNoOfContainers: 2, plannedContainerType: "40HC",
      salesPerson: "rohan.deshpande", pricingCoordinator: "neha.kulkarni",
      remarks: "Vessel in transit, job not yet generated.",
    },
    {
      key: "B5", department: "LCL_EXPORT", enquiryNo: "ENQ/2026/0005", enquiryDate: "2026-12-01", enquiryStatus: "QUOTED",
      client: "ZENITH", carrier: "CMA CGM OTELLO" as never, por: INMAA, pol: INMAA, pod: GBFXT, placeOfDelivery: GBFXT,
      incoTerm: "FOB", serviceType: "CFS-CFS",
      commodity: "Readymade Garments", grossWeight: "3200.00", volume: "14.500",
      salesPerson: "rohan.deshpande",
      remarks: "Awaiting client approval on quoted LCL rate to Felixstowe.",
    },
    {
      key: "B6", department: "LCL_IMPORT", enquiryNo: "ENQ/2026/0006", enquiryDate: "2026-11-22", enquiryStatus: "CONFIRMED",
      client: "ALNOOR", carrier: "EVER GIVEN" as never, pol: NLRTM, pod: AEJEA, placeOfDelivery: AEJEA,
      incoTerm: "CIF", serviceType: "CFS-CFS", voyageKey: "EVER GIVEN-0EH3W",
      shipmentNo: "SHP/2026/0006", shipmentDate: "2026-12-06", shipmentStatus: "Arrived", blStatus: "SURRENDERED", hblNo: "HRZN2026HBL0006",
      jobNo: "JOB/2026/0005", jobDate: "2026-12-07", jobStatus: "Active", operationalStatus: "CUSTOM_CLEARED", mblNo: "EGMB2026006",
      commodity: "Frozen Seafood", grossWeight: "4800.00", volume: "9.800",
      salesPerson: "neha.kulkarni", pricingCoordinator: "neha.kulkarni", salesCoordinator: "fatima.alsuwaidi",
      remarks: "Reefer LCL consolidation cleared customs, awaiting delivery order.",
    },
    {
      key: "B7", department: "AIR_EXPORT", enquiryNo: "ENQ/2026/0007", enquiryDate: "2026-11-25", enquiryStatus: "CONFIRMED",
      client: "ACME", carrierAgent: "GULFSHIP", por: BOM, pol: BOM, pod: DXB, placeOfDelivery: DXB,
      incoTerm: "FCA", serviceType: "Airport-Airport",
      shipmentNo: "SHP/2026/0007", shipmentDate: "2026-11-29", shipmentStatus: "Delivered", blStatus: "ORIGINAL", hblNo: "HRZNAWB0007",
      jobNo: "JOB/2026/0006", jobDate: "2026-11-29", jobStatus: "Closed", operationalStatus: "DELIVERED", mblNo: "176-8891234",
      commodity: "Pharmaceuticals", grossWeight: "650.00", volume: "2.100",
      salesPerson: "rohan.deshpande", pricingCoordinator: "neha.kulkarni", salesCoordinator: "priya.nair",
      remarks: "Temperature-sensitive pharma airfreight, delivered and job closed.",
    },
    {
      key: "B8", department: "AIR_IMPORT", enquiryNo: "ENQ/2026/0008", enquiryDate: "2026-12-03", enquiryStatus: "CONFIRMED",
      client: "BLUEWAVE", por: PVG, pol: PVG, pod: DXB, placeOfDelivery: DXB,
      incoTerm: "FCA", serviceType: "Airport-Airport",
      shipmentNo: "SHP/2026/0008", shipmentDate: "2026-12-07", shipmentStatus: "Arrived", blStatus: "ORIGINAL", hblNo: "HRZNAWB0008",
      commodity: "Consumer Electronics", grossWeight: "420.00", volume: "1.600",
      salesPerson: "neha.kulkarni", pricingCoordinator: "neha.kulkarni",
      remarks: "Urgent electronics component airfreight, awaiting customs release.",
    },
    {
      key: "B9", department: "TRANSPORTATION", enquiryNo: "ENQ/2026/0009", enquiryDate: "2026-12-04", enquiryStatus: "CONFIRMED",
      client: "OMIND", carrierAgent: "SPEEDWAY", pol: INNSA, placeOfDelivery: INNSA,
      serviceType: "Door Delivery",
      shipmentNo: "SHP/2026/0009", shipmentDate: "2026-12-05", shipmentStatus: "In Transit",
      jobNo: "JOB/2026/0007", jobDate: "2026-12-05", jobStatus: "Active", operationalStatus: "SHIPMENT_IN_TRANSIT",
      commodity: "Industrial Machinery", grossWeight: "8000.00", volume: "20.000", plannedNoOfContainers: 1, plannedContainerType: "40GP",
      salesPerson: "priya.nair",
      remarks: "Local trucking leg from Nhava Sheva CFS to client factory, Bhiwandi.",
    },
    {
      key: "B10", department: "SEA_EXPORT_FCL", enquiryNo: "ENQ/2026/0010", enquiryDate: "2026-12-08", enquiryStatus: "PENDING",
      client: "PACRIM", pol: INNSA, pod: USLAX, placeOfDelivery: USLAX,
      commodity: "Auto Spare Parts", grossWeight: "12000.00", volume: "32.000", plannedNoOfContainers: 1, plannedContainerType: "40GP",
      salesPerson: "rohan.deshpande",
      remarks: "Fresh enquiry, pricing to be floated to client.",
    },
    {
      key: "B11", department: "SEA_IMPORT_FCL", enquiryNo: "ENQ/2026/0011", enquiryDate: "2026-11-29", enquiryStatus: "FLOATED",
      client: "ZENITH", pol: GBFXT, pod: INMAA, placeOfDelivery: INMAA,
      commodity: "Textile Fabrics", grossWeight: "16000.00", volume: "42.000", plannedNoOfContainers: 1, plannedContainerType: "40HC",
      salesPerson: "rohan.deshpande",
      remarks: "Rate floated to client for fabric import from Felixstowe.",
    },
    {
      key: "B12", department: "LCL_EXPORT", enquiryNo: "ENQ/2026/0012", enquiryDate: "2026-11-05", enquiryStatus: "CANCELLED",
      client: "ALNOOR", pol: INNSA, pod: SAJED, placeOfDelivery: SAJED,
      commodity: "General Cargo", grossWeight: "1800.00", volume: "6.500",
      salesPerson: "neha.kulkarni",
      remarks: "Client cancelled shipment due to change in sourcing plan.",
    },
    {
      key: "B13", department: "AIR_EXPORT", enquiryNo: "ENQ/2026/0013", enquiryDate: "2026-11-12", enquiryStatus: "LOST",
      client: "OMIND", pol: BOM, pod: SIN, placeOfDelivery: SIN,
      commodity: "Industrial Machinery", grossWeight: "300.00", volume: "1.200",
      salesPerson: "priya.nair",
      remarks: "Lost to competitor on rate.",
    },
    {
      key: "B14", department: "SEA_EXPORT_FCL", enquiryNo: "ENQ/2026/0014", enquiryDate: "2026-12-06", enquiryStatus: "CONFIRMED",
      client: "ACME", carrier: "COSCO SHIPPING UNIVERSE" as never, carrierAgent: "GULFSHIP", por: INMAA, pol: INMAA, pod: LKCMB, placeOfDelivery: LKCMB,
      incoTerm: "FOB", serviceType: "CY-CY",
      shipmentNo: "SHP/2026/0014", shipmentDate: "2026-12-09", shipmentStatus: "Shipped", blStatus: "DRAFT", hblNo: "HRZN2026HBL0014",
      commodity: "Consumer Electronics", grossWeight: "9800.00", volume: "26.000", plannedNoOfContainers: 1, plannedContainerType: "20GP",
      salesPerson: "rohan.deshpande", pricingCoordinator: "neha.kulkarni",
      remarks: "Transhipment consolidation via Colombo; child shipment linked to B2's parent job.",
    },
  ];

  const bookings: Record<string, Awaited<ReturnType<typeof prisma.booking.create>>> = {};
  for (const b of bookingSeed) {
    const booking = await prisma.booking.create({
      data: {
        companyId: company.id,
        branchId: b.client === "BLUEWAVE" || b.client === "ALNOOR" ? dxb.id : b.department === "LCL_EXPORT" || b.pol?.id === INMAA.id ? chn.id : mum.id,
        createdById: usersByUsername[b.salesPerson].id,
        department: b.department,
        enquiryNo: b.enquiryNo,
        enquiryDate: d(b.enquiryDate),
        enquiryStatus: b.enquiryStatus,
        clientOrgId: orgs[b.client].id,
        porId: b.por?.id,
        polId: b.pol?.id,
        podId: b.pod?.id,
        placeOfDeliveryId: b.placeOfDelivery?.id,
        incoTerm: b.incoTerm,
        serviceType: b.serviceType,
        carrierOrgId: b.carrier ? orgs[b.carrier]?.id ?? undefined : undefined,
        carrierAgentOrgId: b.carrierAgent ? orgs[b.carrierAgent].id : undefined,
        vesselId: b.voyageKey ? voyages[b.voyageKey].vesselId : undefined,
        voyageId: b.voyageKey ? voyages[b.voyageKey].id : undefined,
        etd: b.voyageKey ? voyages[b.voyageKey].etd : undefined,
        eta: b.voyageKey ? voyages[b.voyageKey].eta : undefined,
        shipmentNo: b.shipmentNo,
        shipmentDate: b.shipmentDate ? d(b.shipmentDate) : undefined,
        shipmentStatus: b.shipmentStatus,
        blStatus: b.blStatus,
        hblNo: b.hblNo,
        jobNo: b.jobNo,
        jobDate: b.jobDate ? d(b.jobDate) : undefined,
        jobStatus: b.jobStatus,
        operationalStatus: b.operationalStatus as never,
        mblNo: b.mblNo,
        commodityId: commodities[b.commodity].id,
        commodityDescription: b.commodity,
        grossWeight: b.grossWeight,
        volume: b.volume,
        plannedNoOfContainers: b.plannedNoOfContainers,
        plannedContainerTypeId: b.plannedContainerType ? containerTypes[b.plannedContainerType].id : undefined,
        salesPersonId: usersByUsername[b.salesPerson].id,
        pricingCoordinatorId: b.pricingCoordinator ? usersByUsername[b.pricingCoordinator].id : undefined,
        salesCoordinatorId: b.salesCoordinator ? usersByUsername[b.salesCoordinator].id : undefined,
        eBookingUserId: admin.id,
        controllingBranchId: hq.id,
        customerService: "Fatima Al Suwaidi",
        freightTerms: b.incoTerm === "CIF" || b.incoTerm === "CFR" ? "Prepaid" : "Collect",
        remarks: b.remarks,
        internalRemarks: `Created via demo seed for ${b.enquiryNo}.`,
      },
    });
    bookings[b.key] = booking;
  }
  // Link B14 as a child shipment of B2's consolidation job.
  await prisma.booking.update({ where: { id: bookings.B14.id }, data: { parentBookingId: bookings.B2.id } });

  console.log(`Seeded ${Object.keys(bookings).length} bookings.`);

  // -------------------------------------------------------------------------
  // Booking parties
  // -------------------------------------------------------------------------
  const partySeed: { booking: string; type: "SHIPPER" | "CONSIGNEE" | "NOTIFY1" | "AGENT" | "CHA" | "TRANSPORTER" | "CARRIER" | "ORIGIN_AGENT" | "DESTINATION_AGENT"; org: string }[] = [
    { booking: "B1", type: "SHIPPER", org: "ACME" }, { booking: "B1", type: "CONSIGNEE", org: "BLUEWAVE" }, { booking: "B1", type: "DESTINATION_AGENT", org: "GULFSHIP" },
    { booking: "B2", type: "SHIPPER", org: "OMIND" }, { booking: "B2", type: "CONSIGNEE", org: "ALNOOR" }, { booking: "B2", type: "CHA", org: "LOTUS" }, { booking: "B2", type: "ORIGIN_AGENT", org: "GULFSHIP" },
    { booking: "B3", type: "SHIPPER", org: "SILKROAD" }, { booking: "B3", type: "CONSIGNEE", org: "BLUEWAVE" }, { booking: "B3", type: "DESTINATION_AGENT", org: "GULFSHIP" },
    { booking: "B4", type: "SHIPPER", org: "SILKROAD" }, { booking: "B4", type: "CONSIGNEE", org: "PACRIM" }, { booking: "B4", type: "ORIGIN_AGENT", org: "GULFSHIP" },
    { booking: "B5", type: "SHIPPER", org: "ZENITH" }, { booking: "B5", type: "CONSIGNEE", org: "PACRIM" },
    { booking: "B6", type: "SHIPPER", org: "SILKROAD" }, { booking: "B6", type: "CONSIGNEE", org: "ALNOOR" },
    { booking: "B7", type: "SHIPPER", org: "ACME" }, { booking: "B7", type: "CONSIGNEE", org: "ALNOOR" },
    { booking: "B8", type: "SHIPPER", org: "SILKROAD" }, { booking: "B8", type: "CONSIGNEE", org: "BLUEWAVE" },
    { booking: "B9", type: "TRANSPORTER", org: "SPEEDWAY" }, { booking: "B9", type: "CONSIGNEE", org: "OMIND" },
  ];
  for (const p of partySeed) {
    await prisma.bookingParty.create({ data: { bookingId: bookings[p.booking].id, type: p.type, orgId: orgs[p.org].id } });
  }

  // -------------------------------------------------------------------------
  // Booking containers (FCL bookings) + activities/movements/EDI
  // -------------------------------------------------------------------------
  const containerSeed: { booking: string; containerNo: string; sealNo: string; type: string; pcs: number; grossWeight: string; volume: string; commodity: string; isActual: boolean }[] = [
    { booking: "B1", containerNo: "MSCU7283915", sealNo: "SL881234", type: "40HC", pcs: 420, grossWeight: "9200.00", volume: "29.200", commodity: "Consumer Electronics", isActual: true },
    { booking: "B1", containerNo: "MSCU7284021", sealNo: "SL881235", type: "40HC", pcs: 410, grossWeight: "9300.00", volume: "29.200", commodity: "Consumer Electronics", isActual: true },
    { booking: "B2", containerNo: "MSKU5566778", sealNo: "SL772001", type: "40GP", pcs: 12, grossWeight: "12100.00", volume: "30.600", commodity: "Industrial Machinery", isActual: true },
    { booking: "B2", containerNo: "MSKU5566912", sealNo: "SL772002", type: "40GP", pcs: 10, grossWeight: "12100.00", volume: "30.600", commodity: "Industrial Machinery", isActual: true },
    { booking: "B3", containerNo: "CMAU4455667", sealNo: "SL663311", type: "40GP", pcs: 380, grossWeight: "15800.00", volume: "48.100", commodity: "Consumer Electronics", isActual: true },
    { booking: "B4", containerNo: "COSU9988776", sealNo: "SL993322", type: "40HC", pcs: 240, grossWeight: "10500.00", volume: "27.500", commodity: "Auto Spare Parts", isActual: false },
    { booking: "B4", containerNo: "HLXU2233445", sealNo: "SL993323", type: "40HC", pcs: 235, grossWeight: "10500.00", volume: "27.500", commodity: "Auto Spare Parts", isActual: false },
    { booking: "B9", containerNo: "TCLU1122334", sealNo: "SL112200", type: "40GP", pcs: 60, grossWeight: "8000.00", volume: "20.000", commodity: "Industrial Machinery", isActual: true },
    { booking: "B10", containerNo: "EGHU3344556", sealNo: "SL334455", type: "40GP", pcs: 150, grossWeight: "12000.00", volume: "32.000", commodity: "Auto Spare Parts", isActual: false },
    { booking: "B14", containerNo: "CMAU4455889", sealNo: "SL448899", type: "20GP", pcs: 180, grossWeight: "9800.00", volume: "26.000", commodity: "Consumer Electronics", isActual: true },
  ];
  const bookingContainers: Record<string, Awaited<ReturnType<typeof prisma.bookingContainer.create>>> = {};
  for (const c of containerSeed) {
    const bc = await prisma.bookingContainer.create({
      data: {
        bookingId: bookings[c.booking].id, containerTypeId: containerTypes[c.type].id, containerNo: c.containerNo, sealNo: c.sealNo,
        pcs: c.pcs, grossWeight: c.grossWeight, volume: c.volume, commodityId: commodities[c.commodity].id, isActual: c.isActual,
        packDate: c.isActual ? d("2026-11-28") : undefined,
      },
    });
    bookingContainers[c.containerNo] = bc;
  }

  for (const containerNo of ["MSCU7283915", "MSCU7284021"]) {
    await prisma.containerActivity.create({ data: { bookingContainerId: bookingContainers[containerNo].id, activityType: "EXPORT_CARGO_RECEIPT", activityDate: d("2026-11-29"), terminal: "NSICT Terminal" } });
    await prisma.containerActivity.create({ data: { bookingContainerId: bookingContainers[containerNo].id, activityType: "EXPORT_CONTAINER_LOADING", activityDate: d("2026-12-01"), terminal: "NSICT Terminal" } });
    await prisma.containerMovement.create({ data: { bookingContainerId: bookingContainers[containerNo].id, pickupCode: "EMPTY_DEPOT", deliveryCode: "CONTAINER_TERMINAL", movementDate: d("2026-11-27") } });
    await prisma.containerEdiData.create({
      data: {
        bookingContainerId: bookingContainers[containerNo].id, vesselVisit: "026W", operatorCode: "MSC", shippingStatusCode: "LD",
        loadStatus: "FCL", cfsOperator: "NSICT", vgm: "9420.00", vgmDate: d("2026-11-30"), vgmParty: "Shipper", bookingNo: "MSCUBKG2026001",
      },
    });
  }
  for (const containerNo of ["CMAU4455667"]) {
    await prisma.containerActivity.create({ data: { bookingContainerId: bookingContainers[containerNo].id, activityType: "IMPORT_CONTAINER_UNLOADING", activityDate: d("2026-11-29"), terminal: "DP World JAFZA" } });
    await prisma.containerActivity.create({ data: { bookingContainerId: bookingContainers[containerNo].id, activityType: "IMPORT_CARGO_DELIVERY", activityDate: d("2026-12-03"), terminal: "DP World JAFZA" } });
    await prisma.containerMovement.create({ data: { bookingContainerId: bookingContainers[containerNo].id, pickupCode: "CONTAINER_TERMINAL", deliveryCode: "DELIVERY_LOCATION", movementDate: d("2026-12-03") } });
  }
  for (const containerNo of ["TCLU1122334"]) {
    await prisma.containerActivity.create({ data: { bookingContainerId: bookingContainers[containerNo].id, activityType: "CARTING", activityDate: d("2026-12-05"), terminal: "Nhava Sheva CFS" } });
  }

  await prisma.truckPosition.createMany({
    data: [
      { bookingId: bookings.B9.id, truckNo: "MH-04-GT-5521", position: "Nhava Sheva CFS Gate", recordedAt: d("2026-12-05T06:00:00Z") },
      { bookingId: bookings.B9.id, truckNo: "MH-04-GT-5521", position: "JNPT-Mumbai Highway, Panvel", recordedAt: d("2026-12-05T08:30:00Z") },
      { bookingId: bookings.B9.id, truckNo: "MH-04-GT-5521", position: "Client Factory Gate, Bhiwandi", recordedAt: d("2026-12-05T11:15:00Z") },
    ],
  });

  // -------------------------------------------------------------------------
  // Booking KPI / Customs / DSR
  // -------------------------------------------------------------------------
  await prisma.bookingKpi.create({
    data: {
      bookingId: bookings.B1.id, sendRoutingToAgent: d("2026-11-16"), loadingStuffingStatusFollowed: d("2026-11-29"),
      checkVesselAtdSob: d("2026-12-05"), firstUpdateToConsignee: d("2026-12-05"), preAlertDocsReceivedWithInvoice: d("2026-12-06"),
      generateInvoice: d("2026-12-06"), remarks: "On schedule, no exceptions.",
    },
  });
  await prisma.bookingKpi.create({
    data: {
      bookingId: bookings.B3.id, checkArrivalStatusWithLocalCarrier: d("2026-11-27"), secondUpdateToConsigneeWithObl: d("2026-11-28"),
      confirmAta: d("2026-11-28"), getCarrierInvoiceForLocalCharges: d("2026-11-29"), generateInvoice: d("2026-11-30"),
      issueDoEndorsement: d("2026-12-01"), updateAgentForRelease: d("2026-12-02"), remarks: "DO released, delivery in progress.",
    },
  });

  await prisma.bookingCustoms.create({
    data: {
      bookingId: bookings.B2.id, manifestSent: true, atbOn: d("2026-12-05"), icdCarryInDate: d("2026-11-29"), wharfagePaidDate: d("2026-11-30"),
      customsReleaseDate: d("2026-12-01"), portClerk: "Suresh Pawar", assessmentNo: "ASMT/2026/5521", assessmentDate: d("2026-11-30"),
    },
  });
  await prisma.bookingCustoms.create({
    data: {
      bookingId: bookings.B6.id, manifestSent: true, customsReleaseDate: d("2026-12-07"), portClerk: "Fatima Al Suwaidi",
      assessmentNo: "ASMT/AE/2026/0091", assessmentDate: d("2026-12-06"),
    },
  });

  await prisma.shipmentDsr.create({
    data: {
      bookingId: bookings.B3.id, customerRefNo: "BWE-PO-9981", currentStatus: "Out for Delivery", destinationText: "Jebel Ali Free Zone",
      invoiceNumber: "INV-BWE-2026-441", totalPcs: 380, packageType: "Cartons", cargoDesc: "Consumer Electronics", weight: "15800.00",
      size: "40GP", lineName: "Maersk Line", cargoAllocationReceivedDate: d("2026-11-27"), dischargeDate: d("2026-11-28"),
      releaseOrderDate: d("2026-12-01"), doReceivedDate: d("2026-12-01"), portChargesPaidDate: d("2026-11-30"), comments: "On track for delivery today.",
    },
  });

  // -------------------------------------------------------------------------
  // Quotations & EDI exports & AI extraction jobs
  // -------------------------------------------------------------------------
  const quotationSeed = [
    { booking: "B5", quoteNo: "QT/2026/0101", validFrom: "2026-12-01", validTo: "2026-12-31" },
    { booking: "B10", quoteNo: "QT/2026/0102", validFrom: "2026-12-08", validTo: "2027-01-07" },
    { booking: "B11", quoteNo: "QT/2026/0103", validFrom: "2026-11-29", validTo: "2026-12-29" },
  ];
  for (const q of quotationSeed) {
    await prisma.quotation.create({
      data: { companyId: company.id, bookingId: bookings[q.booking].id, quoteNo: q.quoteNo, validFrom: d(q.validFrom), validTo: d(q.validTo), createdById: usersByUsername["rohan.deshpande"].id, status: "CREATED", latestComment: "Awaiting client confirmation." },
    });
  }

  await prisma.ediExport.create({ data: { companyId: company.id, bookingId: bookings.B1.id, ediFormatId: ediFormats.IAL_INDIA.id, fileUrl: "/exports/edi/ENQ-2026-0001-IAL.edi", generatedById: admin.id, remarks: "India customs IAL filing." } });
  await prisma.ediExport.create({ data: { companyId: company.id, bookingId: bookings.B2.id, ediFormatId: ediFormats.CGM.id, fileUrl: "/exports/edi/ENQ-2026-0002-CGM.edi", generatedById: admin.id } });

  const invoiceAttachment = await prisma.attachment.create({
    data: { companyId: company.id, entityType: "Booking", entityId: bookings.B1.id, type: "INTERNAL", fileName: "acme-invoice-2026-0001.pdf", fileUrl: "/uploads/acme-invoice-2026-0001.pdf", uploadedById: admin.id },
  });
  const aiJob1 = await prisma.aiExtractionJob.create({
    data: { companyId: company.id, bookingId: bookings.B1.id, kind: "SINGLE_FILE", provider: "CHATGPT", query: "Extract invoice number, amount and HS code", manualNotes: "Invoice No: HRZN-INV-2026-0001; Amount: USD 3,520.00; HS Code: 8471.", createdById: admin.id },
  });
  await prisma.aiExtractionFile.create({ data: { jobId: aiJob1.id, attachmentId: invoiceAttachment.id, slot: 1 } });

  const quoteAttachment1 = await prisma.attachment.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B10.id, type: "EXTERNAL", fileName: "vendor-quote-maersk.pdf", fileUrl: "/uploads/vendor-quote-maersk.pdf", uploadedById: usersByUsername["neha.kulkarni"].id } });
  const quoteAttachment2 = await prisma.attachment.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B10.id, type: "EXTERNAL", fileName: "vendor-quote-msc.pdf", fileUrl: "/uploads/vendor-quote-msc.pdf", uploadedById: usersByUsername["neha.kulkarni"].id } });
  const aiJob2 = await prisma.aiExtractionJob.create({
    data: { companyId: company.id, bookingId: bookings.B10.id, kind: "VENDOR_QUOTE_COMPARE", provider: "GEMINI", query: "Compare vendor freight quotes for lowest landed cost", manualNotes: "MSC quote is USD 120 cheaper per container; recommended carrier.", createdById: usersByUsername["neha.kulkarni"].id },
  });
  await prisma.aiExtractionFile.create({ data: { jobId: aiJob2.id, attachmentId: quoteAttachment1.id, slot: 1 } });
  await prisma.aiExtractionFile.create({ data: { jobId: aiJob2.id, attachmentId: quoteAttachment2.id, slot: 2 } });

  const cardAttachment = await prisma.attachment.create({ data: { companyId: company.id, entityType: "Organization", entityId: orgs.SILKROAD.id, type: "INTERNAL", fileName: "liwei-visiting-card.jpg", fileUrl: "/uploads/liwei-visiting-card.jpg", uploadedById: usersByUsername["rohan.deshpande"].id } });
  const aiJob3 = await prisma.aiExtractionJob.create({
    data: { companyId: company.id, organizationId: orgs.SILKROAD.id, kind: "VISITING_CARD", provider: "CHATGPT", query: "Extract contact details from visiting card", manualNotes: "Li Wei, Overseas Sales Manager, +86 138 0013 8000, li.wei@silkroadfreight.example", createdById: usersByUsername["rohan.deshpande"].id },
  });
  await prisma.aiExtractionFile.create({ data: { jobId: aiJob3.id, attachmentId: cardAttachment.id, slot: 1 } });

  console.log("Bookings, containers, KPI/customs/DSR, quotations & AI jobs seeded.");

  // -------------------------------------------------------------------------
  // Booking charges + vouchers + GL entries + payment requests + allocations
  // -------------------------------------------------------------------------
  type ChargeSeed = { booking: string; charge: string; currency: typeof USD; qty: string; sale: string; cost: string };
  const chargeSeed: ChargeSeed[] = [
    { booking: "B1", charge: "OFR", currency: USD, qty: "2.00", sale: "1450.00", cost: "1250.00" },
    { booking: "B1", charge: "THC", currency: USD, qty: "2.00", sale: "180.00", cost: "150.00" },
    { booking: "B1", charge: "BL", currency: USD, qty: "1.00", sale: "60.00", cost: "40.00" },
    { booking: "B2", charge: "OFR", currency: USD, qty: "2.00", sale: "1900.00", cost: "1650.00" },
    { booking: "B2", charge: "CUS", currency: EUR, qty: "1.00", sale: "150.00", cost: "95.00" },
    { booking: "B3", charge: "THC", currency: AED, qty: "1.00", sale: "700.00", cost: "580.00" },
    { booking: "B3", charge: "TRK", currency: AED, qty: "1.00", sale: "350.00", cost: "280.00" },
    { booking: "B7", charge: "AWF", currency: USD, qty: "650.00", sale: "2.85", cost: "2.10" },
    { booking: "B7", charge: "FSC", currency: USD, qty: "650.00", sale: "0.45", cost: "0.30" },
    { booking: "B9", charge: "TRK", currency: INR, qty: "1.00", sale: "18500.00", cost: "14500.00" },
  ];
  const bookingCharges: Awaited<ReturnType<typeof prisma.bookingCharge.create>>[] = [];
  for (const c of chargeSeed) {
    const bc = await prisma.bookingCharge.create({
      data: { bookingId: bookings[c.booking].id, chargeMasterId: chargeMasters[c.charge].id, currencyId: c.currency.id, qty: c.qty, saleRate: c.sale, costRate: c.cost, status: "ACTIVE" },
    });
    bookingCharges.push(bc);
  }

  async function createVoucher(opts: {
    jtmCode: "SALES_INVOICE" | "PURCHASE_INVOICE" | "RECEIPT_VOUCHER" | "PAYMENT_VOUCHER";
    voucherNo: string;
    voucherDate: string;
    org: typeof orgs.ACME;
    currency: typeof USD;
    amount: string;
    bookingKey?: string;
    status?: "CREATED" | "APPROVED" | "POSTED" | "CANCELLED";
    debitAccount: string;
    creditAccount: string;
  }) {
    const voucher = await prisma.voucher.create({
      data: {
        companyId: company.id, branchId: hq.id, createdById: usersByUsername["arjun.mehta"].id, jtmCode: opts.jtmCode,
        voucherNo: opts.voucherNo, voucherDate: d(opts.voucherDate), orgId: opts.org.id, currencyId: opts.currency.id, amount: opts.amount,
        status: opts.status ?? "POSTED", bookingId: opts.bookingKey ? bookings[opts.bookingKey].id : undefined, glDate: d(opts.voucherDate),
        book: opts.jtmCode === "SALES_INVOICE" || opts.jtmCode === "RECEIPT_VOUCHER" ? "Sales Book" : "Purchase Book",
        controllingBranchId: hq.id, coaId: coa[opts.debitAccount].id, fcyAmount: opts.amount, receivedFromPaidTo: opts.org.name,
        period: opts.voucherDate.slice(0, 7), paymentMode: opts.jtmCode === "RECEIPT_VOUCHER" || opts.jtmCode === "PAYMENT_VOUCHER" ? "Bank Transfer" : undefined,
      },
    });
    await prisma.gLEntry.create({ data: { companyId: company.id, voucherId: voucher.id, accountId: coa[opts.debitAccount].id, entryDate: d(opts.voucherDate), debit: opts.amount, credit: "0.00" } });
    await prisma.gLEntry.create({ data: { companyId: company.id, voucherId: voucher.id, accountId: coa[opts.creditAccount].id, entryDate: d(opts.voucherDate), debit: "0.00", credit: opts.amount } });
    return voucher;
  }

  const salesInvoice1 = await createVoucher({ jtmCode: "SALES_INVOICE", voucherNo: "SINV/2026/0001", voucherDate: "2026-12-02", org: orgs.ACME, currency: USD, amount: "3520.00", bookingKey: "B1", debitAccount: "AR", creditAccount: "SALES" });
  const purchaseInvoice1 = await createVoucher({ jtmCode: "PURCHASE_INVOICE", voucherNo: "PINV/2026/0001", voucherDate: "2026-12-02", org: orgs.MAERSK, currency: USD, amount: "2900.00", bookingKey: "B1", debitAccount: "COGS", creditAccount: "AP" });
  const receipt1 = await createVoucher({ jtmCode: "RECEIPT_VOUCHER", voucherNo: "RCPT/2026/0001", voucherDate: "2026-12-09", org: orgs.ACME, currency: USD, amount: "3520.00", bookingKey: "B1", debitAccount: "BANK", creditAccount: "AR" });
  const payment1 = await createVoucher({ jtmCode: "PAYMENT_VOUCHER", voucherNo: "PYMT/2026/0001", voucherDate: "2026-12-09", org: orgs.MAERSK, currency: USD, amount: "2900.00", bookingKey: "B1", debitAccount: "AP", creditAccount: "BANK" });

  const salesInvoice2 = await createVoucher({ jtmCode: "SALES_INVOICE", voucherNo: "SINV/2026/0002", voucherDate: "2026-12-05", org: orgs.OMIND, currency: EUR, amount: "4150.00", bookingKey: "B2", debitAccount: "AR", creditAccount: "SALES" });
  const purchaseInvoice2 = await createVoucher({ jtmCode: "PURCHASE_INVOICE", voucherNo: "PINV/2026/0002", voucherDate: "2026-12-05", org: orgs.LOTUS, currency: EUR, amount: "1745.00", bookingKey: "B2", debitAccount: "COGS", creditAccount: "AP", status: "APPROVED" });

  const salesInvoice3 = await createVoucher({ jtmCode: "SALES_INVOICE", voucherNo: "SINV/2026/0003", voucherDate: "2026-12-03", org: orgs.BLUEWAVE, currency: AED, amount: "1050.00", bookingKey: "B3", debitAccount: "AR", creditAccount: "SALES" });

  const salesInvoice4 = await createVoucher({ jtmCode: "SALES_INVOICE", voucherNo: "SINV/2026/0004", voucherDate: "2026-11-29", org: orgs.ACME, currency: USD, amount: "2145.00", bookingKey: "B7", debitAccount: "AR", creditAccount: "SALES" });

  const salesInvoice5 = await createVoucher({ jtmCode: "SALES_INVOICE", voucherNo: "SINV/2026/0005", voucherDate: "2026-12-05", org: orgs.OMIND, currency: INR, amount: "22000.00", bookingKey: "B9", debitAccount: "AR", creditAccount: "SALES", status: "APPROVED" });

  await prisma.bookingCharge.updateMany({ where: { bookingId: bookings.B1.id, chargeMasterId: { in: [chargeMasters.OFR.id, chargeMasters.THC.id, chargeMasters.BL.id] } }, data: { saleVoucherId: salesInvoice1.id, costVoucherId: purchaseInvoice1.id } });
  await prisma.bookingCharge.updateMany({ where: { bookingId: bookings.B2.id }, data: { saleVoucherId: salesInvoice2.id, costVoucherId: purchaseInvoice2.id } });
  await prisma.bookingCharge.updateMany({ where: { bookingId: bookings.B3.id }, data: { saleVoucherId: salesInvoice3.id } });
  await prisma.bookingCharge.updateMany({ where: { bookingId: bookings.B7.id }, data: { saleVoucherId: salesInvoice4.id } });
  await prisma.bookingCharge.updateMany({ where: { bookingId: bookings.B9.id }, data: { saleVoucherId: salesInvoice5.id } });

  await prisma.voucherAllocation.create({ data: { paymentVoucherId: receipt1.id, invoiceVoucherId: salesInvoice1.id, amount: "3520.00" } });
  await prisma.voucherAllocation.create({ data: { paymentVoucherId: payment1.id, invoiceVoucherId: purchaseInvoice1.id, amount: "2900.00" } });

  await prisma.paymentRequest.create({
    data: { companyId: company.id, branchId: hq.id, orgId: orgs.LOTUS.id, bookingId: bookings.B2.id, requestNo: "PR/2026/0001", status: "VOUCHER_NOT_GENERATED", amount: "1745.00", currencyId: EUR.id, narration: "Customs clearance & CHA charges for ENQ/2026/0002", createdById: usersByUsername["arjun.mehta"].id },
  });
  await prisma.paymentRequest.create({
    data: { companyId: company.id, branchId: hq.id, orgId: orgs.MAERSK.id, bookingId: bookings.B1.id, requestNo: "PR/2026/0002", status: "VOUCHER_GENERATED", amount: "2900.00", currencyId: USD.id, narration: "Ocean freight payment for ENQ/2026/0001", voucherId: payment1.id, createdById: usersByUsername["arjun.mehta"].id },
  });

  console.log("Vouchers, GL entries, payment requests & allocations seeded.");

  // -------------------------------------------------------------------------
  // Employees + child records + leave requests + salary payments
  // -------------------------------------------------------------------------
  type EmployeeSeed = {
    employeeCode: string; name: string; designation: string; department: string; email: string; phone: string;
    monthlySalary: string; branch: typeof hq; gender: "Male" | "Female"; dob: string; joiningDate: string; nationality: string;
    headCode?: string;
  };
  const employeeSeed: EmployeeSeed[] = [
    { employeeCode: "EMP001", name: "Priya Nair", designation: "Operations Executive", department: "Sea Export FCL", email: "priya.nair@horizonline-ffw.com", phone: "+91 98200 11001", monthlySalary: "45000.00", branch: mum, gender: "Female", dob: "1992-03-14", joiningDate: "2023-01-15", nationality: "Indian", headCode: "EMP008" },
    { employeeCode: "EMP002", name: "Arjun Mehta", designation: "Accounts Executive", department: "Accounts", email: "arjun.mehta@horizonline-ffw.com", phone: "+91 98200 11002", monthlySalary: "40000.00", branch: hq, gender: "Male", dob: "1990-07-22", joiningDate: "2022-06-01", nationality: "Indian", headCode: "EMP008" },
    { employeeCode: "EMP003", name: "Fatima Al Suwaidi", designation: "Customer Service Executive", department: "Customer Service", email: "fatima.alsuwaidi@horizonline-ffw.com", phone: "+971 50 111 2003", monthlySalary: "9500.00", branch: dxb, gender: "Female", dob: "1994-11-02", joiningDate: "2023-09-10", nationality: "Emirati", headCode: "EMP008" },
    { employeeCode: "EMP004", name: "Rohan Deshpande", designation: "Sales Executive", department: "Sales", email: "rohan.deshpande@horizonline-ffw.com", phone: "+91 98200 11004", monthlySalary: "38000.00", branch: mum, gender: "Male", dob: "1991-05-30", joiningDate: "2023-03-20", nationality: "Indian", headCode: "EMP008" },
    { employeeCode: "EMP005", name: "Kavya Subramaniam", designation: "HR Executive", department: "HR", email: "kavya.subramaniam@horizonline-ffw.com", phone: "+91 98200 11005", monthlySalary: "36000.00", branch: hq, gender: "Female", dob: "1993-09-18", joiningDate: "2022-11-01", nationality: "Indian", headCode: "EMP008" },
    { employeeCode: "EMP006", name: "Imran Sheikh", designation: "Documentation Executive", department: "Documentation", email: "imran.sheikh@horizonline-ffw.com", phone: "+91 98200 11006", monthlySalary: "32000.00", branch: chn, gender: "Male", dob: "1995-01-25", joiningDate: "2024-02-12", nationality: "Indian", headCode: "EMP008" },
    { employeeCode: "EMP007", name: "Neha Kulkarni", designation: "Pricing Coordinator", department: "Customer Service", email: "neha.kulkarni@horizonline-ffw.com", phone: "+91 98200 11007", monthlySalary: "42000.00", branch: hq, gender: "Female", dob: "1990-12-05", joiningDate: "2021-08-16", nationality: "Indian", headCode: "EMP008" },
    { employeeCode: "EMP008", name: "Vikram Rathi", designation: "Branch Manager", department: "Management", email: "vikram.rathi@horizonline-ffw.com", phone: "+91 98200 11008", monthlySalary: "95000.00", branch: hq, gender: "Male", dob: "1982-04-09", joiningDate: "2018-04-01", nationality: "Indian" },
  ];

  const employees: Record<string, Awaited<ReturnType<typeof prisma.employee.create>>> = {};
  for (const e of employeeSeed) {
    const employee = await prisma.employee.create({
      data: {
        companyId: company.id, employeeCode: e.employeeCode, name: e.name, designation: e.designation, department: e.department,
        email: e.email, phone: e.phone, joiningDate: d(e.joiningDate), monthlySalary: e.monthlySalary, branchId: e.branch.id,
        displayName: e.name, employeeType: "Permanent", employmentStatus: "Active",
        firstName: e.name.split(" ")[0], lastName: e.name.split(" ").slice(-1)[0], dateOfBirth: d(e.dob), gender: e.gender,
        maritalStatus: "Married", nationality: e.nationality, phoneNo: e.phone,
        annualLeaveDays: 21, casualLeaveDays: 12, emergencyLeaveDays: 5, sickLeaveDays: 14, otherLeaveDays: 3,
        officeMobileNo: e.phone, officeEmailId: e.email, grade: e.designation.includes("Manager") ? "M1" : "E2",
        panNo: `AAAPX${1000 + Object.keys(employees).length}X`, bankName: "HDFC Bank", bankAccountName: e.name,
        basicSalary: (parseFloat(e.monthlySalary) * 0.6).toFixed(2), allowance: (parseFloat(e.monthlySalary) * 0.4).toFixed(2), totalSalary: e.monthlySalary,
      },
    });
    employees[e.employeeCode] = employee;

    await prisma.employeeEducation.create({ data: { employeeId: employee.id, course: "B.Com", institute: "University of Mumbai", passedOutYear: 2014, completionStatus: "Completed", percentage: "68.50" } });
    await prisma.employeeAddress.create({ data: { employeeId: employee.id, buildingName: "Sunrise Apartments", doorNo: "B-204", street: "Linking Road", territoryArea: "Bandra West", city: e.branch.code === "DXB" ? "Dubai" : "Mumbai", zoneState: e.branch.code === "DXB" ? "Dubai" : "Maharashtra", zipPostal: e.branch.code === "DXB" ? "00000" : "400050", country: e.branch.code === "DXB" ? "United Arab Emirates" : "India", mobile: e.phone, email: e.email } });
    await prisma.employeeDocument.create({ data: { employeeId: employee.id, type: "PASSPORT", documentNo: `P${7000000 + Object.keys(employees).length}`, authorityName: "Regional Passport Office", placeOfIssue: e.branch.code === "DXB" ? "Dubai" : "Mumbai", dateOfIssue: d("2020-01-10"), dateOfExpiry: d("2030-01-09") } });
    await prisma.employeeDocument.create({ data: { employeeId: employee.id, type: "PAN", documentNo: `AAAPX${1000 + Object.keys(employees).length}X`, authorityName: "Income Tax Department" } });
    await prisma.employeeExperience.create({ data: { employeeId: employee.id, companyName: "Seaways Shipping Agencies", designation: "Junior Executive", department: e.department, fromDate: d("2019-06-01"), toDate: d(e.joiningDate), natureOfJob: "Full-time", reasonForRelieving: "Career growth" } });
    await prisma.employeeAccount.create({ data: { employeeId: employee.id, coaCode: `EMP-${e.employeeCode}-SAL`, currencyId: e.branch.code === "DXB" ? AED.id : INR.id, createdById: admin.id } });
    await prisma.employeeBank.create({ data: { employeeId: employee.id, bankName: "HDFC Bank", bankBranch: e.branch.code === "DXB" ? "Dubai Deira Branch" : "Bandra West Branch", chequeAccountHolderName: e.name, accountHolderFullName: e.name, accountNo: `5020${100000000 + Object.keys(employees).length}`, accountType: "SAVINGS", ifscCode: e.branch.code === "DXB" ? undefined : "HDFC0000240", swiftCode: e.branch.code === "DXB" ? "HDFCAEAD" : "HDFCINBB", country: e.branch.code === "DXB" ? "United Arab Emirates" : "India" } });
  }
  for (const e of employeeSeed) {
    if (e.headCode) {
      await prisma.employee.update({ where: { id: employees[e.employeeCode].id }, data: { departmentHeadId: employees[e.headCode].id } });
    }
  }

  const leaveRequestSeed = [
    { emp: "EMP001", type: "CASUAL" as const, from: "2026-12-15", to: "2026-12-16", status: "APPROVED" as const, reason: "Family function" },
    { emp: "EMP001", type: "SICK" as const, from: "2026-11-10", to: "2026-11-11", status: "APPROVED" as const, reason: "Fever" },
    { emp: "EMP002", type: "EARNED" as const, from: "2026-12-24", to: "2026-12-26", status: "PENDING" as const, reason: "Year-end travel" },
    { emp: "EMP003", type: "CASUAL" as const, from: "2026-12-20", to: "2026-12-20", status: "APPROVED" as const, reason: "Personal work" },
    { emp: "EMP004", type: "SICK" as const, from: "2026-11-05", to: "2026-11-06", status: "REJECTED" as const, reason: "Insufficient balance" },
    { emp: "EMP005", type: "EARNED" as const, from: "2026-12-29", to: "2027-01-02", status: "PENDING" as const, reason: "New Year vacation" },
    { emp: "EMP006", type: "UNPAID" as const, from: "2026-11-20", to: "2026-11-22", status: "APPROVED" as const, reason: "Personal emergency" },
    { emp: "EMP007", type: "CASUAL" as const, from: "2026-12-18", to: "2026-12-18", status: "CANCELLED" as const, reason: "Plans changed" },
  ];
  for (const l of leaveRequestSeed) {
    const days = Math.round((d(l.to).getTime() - d(l.from).getTime()) / 86400000) + 1;
    await prisma.leaveRequest.create({
      data: {
        companyId: company.id, employeeId: employees[l.emp].id, leaveType: l.type, fromDate: d(l.from), toDate: d(l.to), reason: l.reason,
        status: l.status, decidedById: l.status === "PENDING" ? undefined : usersByUsername["kavya.subramaniam"].id, decidedAt: l.status === "PENDING" ? undefined : d(l.from),
        branchId: employees[l.emp].branchId ?? undefined, noOfDays: days, departmentHeadId: employees.EMP008.id, clAvailableDays: 12, annualAvailableDays: 21,
      },
    });
  }

  const salaryMonths = ["2026-10-01", "2026-11-01", "2026-12-01"];
  for (const e of employeeSeed) {
    for (const [i, month] of salaryMonths.entries()) {
      const isPaid = i < 2;
      await prisma.salaryPayment.create({
        data: {
          companyId: company.id, employeeId: employees[e.employeeCode].id, month: d(month), amount: e.monthlySalary,
          status: isPaid ? "PAID" : "PENDING", paidDate: isPaid ? d(month.slice(0, 8) + "05") : undefined,
          salaryDate: d(month.slice(0, 8) + "01"), branchId: e.branch.id, workingDays: 26, clDays: 1, plDays: 0, slDays: 0,
          earnings: e.monthlySalary, deductions: (parseFloat(e.monthlySalary) * 0.08).toFixed(2), currencyId: e.branch.code === "DXB" ? AED.id : INR.id,
          drCr: "Cr", paymentType: "Bank Transfer", payName: e.name, divisionId: divisions.FF.id,
          period: month.slice(0, 7), narration: `Salary for ${month.slice(0, 7)}`,
        },
      });
    }
  }

  console.log(`Seeded ${Object.keys(employees).length} employees with full child records, leave requests & salary payments.`);

  // -------------------------------------------------------------------------
  // Sales module: call sheets, leads, client requests, rate charges, budgets
  // -------------------------------------------------------------------------
  const callSheetSeed = [
    { client: "ACME", activity: "Cold Call", remarks: "Discussed Q1 2027 volume forecast, client happy with service levels.", status: "Active" },
    { client: "ZENITH", activity: "Follow-up Visit", remarks: "Visited factory, confirmed new LCL lane to Felixstowe.", status: "Booked" },
    { client: "PACRIM", activity: "Demo Presentation", remarks: "Presented online tracking portal demo, positive feedback.", status: "In Progress" },
    { client: "ALNOOR", activity: "Contract Negotiation", remarks: "Negotiating annual rate contract for LCL imports.", status: "Prospect" },
    { client: undefined, activity: "Site Visit", remarks: "Prospecting new client in Bhiwandi industrial belt.", status: "Call Planned" },
    { client: "OMIND", activity: "Renewal Discussion", remarks: "Renewed annual transportation contract.", status: "Booked" },
  ];
  for (const c of callSheetSeed) {
    await prisma.salesCallSheet.create({
      data: {
        companyId: company.id, salesPersonId: usersByUsername["rohan.deshpande"].id, activity: c.activity, salesPersonRemarks: c.remarks,
        clientOrgId: c.client ? orgs[c.client].id : undefined, territoryArea: "Mumbai Metro", clientCategoryPotential: "High",
        services: ["SEA_EXPORT_FCL", "SEA_IMPORT_FCL"], status: c.status, createdById: usersByUsername["rohan.deshpande"].id,
      },
    });
  }

  const salesLeadSeed = [
    { clientName: "Nova Pharma Exports", email: "procurement@novapharma.example", status: "Enquiry" },
    { clientName: "Coastal Seafoods Pvt Ltd", email: "exports@coastalseafoods.example", status: "Quoted" },
    { clientName: "BrightTex Garments LLP", email: "sales@brighttex.example", status: "Negotiation" },
    { clientName: "Orion Auto Components", email: "logistics@orionauto.example", status: "Confirmed" },
    { clientName: "Spicewood Traders", email: "info@spicewoodtraders.example", status: "Enquiry" },
    { clientName: "Falcon Steel Industries", email: "shipping@falconsteel.example", status: "Lost" },
    { clientName: "Everbright Furniture Co", email: "exports@everbrightfurniture.example", status: "Quoted" },
    { clientName: "Metro Electronics Trading", email: "procurement@metroelectronics.example", status: "Confirmed" },
  ];
  for (const [i, l] of salesLeadSeed.entries()) {
    await prisma.salesLead.create({
      data: {
        companyId: company.id, clientName: l.clientName, emailTo: l.email, salespersonEmail: "rohan.deshpande@horizonline-ffw.com",
        contactNo: "+91 98200 2" + String(2000 + i), status: l.status, followupDate: d("2026-12-15"), services: ["SEA_EXPORT_FCL", "LCL_EXPORT"],
        countryId: IN.id, contactPersonName: l.clientName.split(" ")[0] + " Rep", createdById: usersByUsername["rohan.deshpande"].id,
      },
    });
  }

  const clientRequestSeed = [
    { code: "CRQ001", name: "Veda Organics Pvt Ltd", type: "New Client", category: "SHIPPER", port: "Nhava Sheva" },
    { code: "CRQ002", name: "Starline Trading Co", type: "New Client", category: "CONSIGNEE", port: "Jebel Ali" },
    { code: "CRQ003", name: "Golden Harvest Exports", type: "Credit Review", category: "CLIENT", port: "Chennai" },
    { code: "CRQ004", name: "Prime Movers Logistics", type: "New Vendor", category: "TRANSPORTER", port: "Mumbai" },
    { code: "CRQ005", name: "Atlas Marine Services", type: "New Vendor", category: "CHA", port: "Mumbai" },
  ];
  for (const c of clientRequestSeed) {
    await prisma.clientRequest.create({ data: { companyId: company.id, code: c.code, name: c.name, type: c.type, category: c.category, port: c.port, createdById: usersByUsername["rohan.deshpande"].id } });
  }

  const rateChargeSeed = [
    { client: "ACME", charge: "OFR", currency: USD, qty: "1.000", amount: "1450.00" },
    { client: "ZENITH", charge: "OFR", currency: USD, qty: "1.000", amount: "2100.00" },
    { client: "BLUEWAVE", charge: "THC", currency: AED, qty: "1.000", amount: "700.00" },
    { client: "PACRIM", charge: "OFR", currency: USD, qty: "1.000", amount: "1800.00" },
    { client: "ALNOOR", charge: "CUS", currency: AED, qty: "1.000", amount: "450.00" },
    { client: "OMIND", charge: "TRK", currency: INR, qty: "1.000", amount: "18500.00" },
    { client: "ACME", charge: "AWF", currency: USD, qty: "1.000", amount: "2.85" },
    { client: "BLUEWAVE", charge: "AWF", currency: USD, qty: "1.000", amount: "3.10" },
  ];
  for (const r of rateChargeSeed) {
    await prisma.rateCharge.create({
      data: {
        companyId: company.id, chargeDescriptionId: chargeMasters[r.charge].id, clientOrgId: orgs[r.client].id, currencyId: r.currency.id,
        quantity: r.qty, currencyAmount: r.amount, localAmount: r.amount, destination: "ALL", createdById: usersByUsername["neha.kulkarni"].id,
      },
    });
  }

  const salesBudgetSeed = [
    { salesman: "rohan.deshpande", department: "SEA_EXPORT_FCL" as const, client: "ACME", carrier: "MAERSK", por: INNSA, pof: AEJEA, noOfShipment: 8, noOf20: 2, noOf40: 14, saleUsd: "28000.00", costUsd: "24200.00" },
    { salesman: "rohan.deshpande", department: "LCL_EXPORT" as const, client: "ZENITH", carrier: "CMA CGM OTELLO" as never, por: INMAA, pof: GBFXT, noOfShipment: 5, noOf20: 0, noOf40: 0, saleUsd: "9500.00", costUsd: "7800.00" },
    { salesman: "neha.kulkarni", department: "SEA_IMPORT_FCL" as const, client: "ALNOOR", carrier: "EVER GIVEN" as never, por: NLRTM, pof: AEJEA, noOfShipment: 6, noOf20: 0, noOf40: 10, saleUsd: "19800.00", costUsd: "16500.00" },
    { salesman: "neha.kulkarni", department: "AIR_IMPORT" as const, client: "BLUEWAVE", por: PVG, pof: DXB, noOfShipment: 10, noOf20: 0, noOf40: 0, saleUsd: "14200.00", costUsd: "11600.00" },
  ];
  for (const b of salesBudgetSeed) {
    await prisma.salesBudget.create({
      data: {
        companyId: company.id, salesmanId: usersByUsername[b.salesman].id, date: d("2026-12-01"), frequency: "Monthly", department: b.department,
        regionId: regions.AP.id, porId: b.por.id, pofId: b.pof.id, carrierOrgId: b.carrier ? orgs[b.carrier]?.id : undefined, clientOrgId: orgs[b.client].id,
        noOfShipment: b.noOfShipment, noOf20: b.noOf20, noOf40: b.noOf40, noOfTeu: b.noOf20 + b.noOf40 * 2, volume: "120.000", weight: "15000.00",
        saleUsdAmount: b.saleUsd, costUsdAmount: b.costUsd, gpUsdAmount: (parseFloat(b.saleUsd) - parseFloat(b.costUsd)).toFixed(2),
        saleLocalAmount: (parseFloat(b.saleUsd) * 83.45).toFixed(2), costLocalAmount: (parseFloat(b.costUsd) * 83.45).toFixed(2),
        gpLocalAmount: ((parseFloat(b.saleUsd) - parseFloat(b.costUsd)) * 83.45).toFixed(2), createdById: usersByUsername["vikram.rathi"].id,
      },
    });
  }

  console.log("Sales module (call sheets, leads, client requests, rate charges, budgets) seeded.");

  // -------------------------------------------------------------------------
  // Sailing schedules & dock schedules
  // -------------------------------------------------------------------------
  const sailingScheduleSeed = [
    { vessel: "MSC AURORA", voyageNo: "026W", carrier: "MAERSK", pol: INNSA, pod: AEJEA, polEtd: "2026-12-05", podEta: "2026-12-12", fcl: true },
    { vessel: "MAERSK DETROIT", voyageNo: "408E", carrier: "MAERSK", pol: CNSHA, pod: USLAX, polEtd: "2026-12-02", podEta: "2026-12-18", fcl: true },
    { vessel: "CMA CGM OTELLO", voyageNo: "117N", carrier: "CMACGM", pol: INMAA, pod: GBFXT, polEtd: "2026-12-08", podEta: "2026-12-30", lcl: true },
    { vessel: "EVER GIVEN", voyageNo: "0EH3W", carrier: "MSC", pol: NLRTM, pod: AEJEA, polEtd: "2026-12-04", podEta: "2026-12-16", fcl: true, lcl: true },
    { vessel: "COSCO SHIPPING UNIVERSE", voyageNo: "045S", carrier: "MSC", pol: CNSZX, pod: SAJED, polEtd: "2026-12-06", podEta: "2026-12-21", coload: true },
    { vessel: "MSC AURORA", voyageNo: "031W", carrier: "MAERSK", pol: AEJEA, pod: INNSA, polEtd: "2026-12-20", podEta: "2026-12-27", fcl: true },
    { vessel: "MAERSK DETROIT", voyageNo: "412E", carrier: "MAERSK", pol: USLAX, pod: CNSHA, polEtd: "2026-12-22", podEta: "2027-01-07", fcl: true },
    { vessel: "EVER GIVEN", voyageNo: "0EJ1E", carrier: "MSC", pol: AEJEA, pod: NLRTM, polEtd: "2026-12-24", podEta: "2027-01-05", fcl: true },
  ];
  for (const s of sailingScheduleSeed) {
    await prisma.sailingSchedule.create({
      data: {
        companyId: company.id, vesselId: vessels[s.vessel].id, voyageNo: s.voyageNo, carrierOrgId: orgs[s.carrier].id, carrierRefNo: `CRN-${s.voyageNo}`,
        categoryFcl: !!s.fcl, categoryLcl: !!s.lcl, categoryCoload: !!s.coload, polId: s.pol.id, polEtd: d(s.polEtd), cutoff: d(s.polEtd), podId: s.pod.id, podEta: d(s.podEta), isPublishWeb: true,
      },
    });
  }

  const dockScheduleSeed = [
    { date: "2026-12-11", time: "09:00", vehicleNo: "MH-04-GT-5521", truckType: "40ft Trailer", containerNo: "TCLU1122334", client: "OMIND", dock: "Dock 1", type: "Loading" },
    { date: "2026-12-11", time: "11:30", vehicleNo: "MH-04-GT-6610", truckType: "20ft Trailer", containerNo: "MSKU5566778", client: "ACME", dock: "Dock 2", type: "Unloading" },
    { date: "2026-12-12", time: "08:00", vehicleNo: "MH-12-BV-3390", truckType: "40ft Trailer", containerNo: "CMAU4455667", client: "BLUEWAVE", dock: "Dock 3", type: "Unloading" },
    { date: "2026-12-12", time: "14:00", vehicleNo: "MH-04-GT-7781", truckType: "40ft Trailer", containerNo: "MSCU7283915", client: "ACME", dock: "Dock 1", type: "Loading" },
    { date: "2026-12-13", time: "10:00", vehicleNo: "MH-04-GT-8899", truckType: "20ft Trailer", containerNo: "EGHU3344556", client: "PACRIM", dock: "Dock 2", type: "Loading" },
    { date: "2026-12-13", time: "16:00", vehicleNo: "MH-04-GT-9001", truckType: "40ft Trailer", containerNo: "HLXU2233445", client: "PACRIM", dock: "Dock 3", type: "Loading" },
  ];
  for (const ds of dockScheduleSeed) {
    await prisma.dockSchedule.create({
      data: {
        companyId: company.id, branchId: mum.id, date: d(ds.date), scheduleTime: ds.time, vehicleNo: ds.vehicleNo, truckType: ds.truckType,
        containerNo: ds.containerNo, refNo: `DOCK-${ds.vehicleNo}`, clientOrgId: orgs[ds.client].id, allocatedDock: ds.dock, loadingUnloadingType: ds.type,
      },
    });
  }

  console.log("Sailing & dock schedules seeded.");

  // -------------------------------------------------------------------------
  // Generic sidebar data: comments, follow-ups, notifications, backups,
  // bookmarks, tracking users, audit log
  // -------------------------------------------------------------------------
  await prisma.comment.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B1.id, userId: usersByUsername["priya.nair"].id, body: "Containers gated in at NSICT ahead of schedule." } });
  await prisma.comment.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B3.id, userId: usersByUsername["fatima.alsuwaidi"].id, body: "Client requested delivery before Friday, DO endorsement expedited." } });
  await prisma.comment.create({ data: { companyId: company.id, entityType: "Organization", entityId: orgs.ACME.id, userId: usersByUsername["rohan.deshpande"].id, body: "Client confirmed Q1 2027 volume commitment of 40 TEU/month." } });

  await prisma.followUp.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B5.id, dueDate: d("2026-12-13"), remarks: "Follow up with Zenith Apparels on quote QT/2026/0101.", assignedToId: usersByUsername["rohan.deshpande"].id, createdById: usersByUsername["rohan.deshpande"].id } });
  await prisma.followUp.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B11.id, dueDate: d("2026-12-14"), remarks: "Confirm floated rate with Zenith Apparels for fabric import.", assignedToId: usersByUsername["rohan.deshpande"].id, createdById: usersByUsername["neha.kulkarni"].id } });
  await prisma.followUp.create({ data: { companyId: company.id, entityType: "PaymentRequest", entityId: (await prisma.paymentRequest.findFirstOrThrow({ where: { requestNo: "PR/2026/0001" } })).id, dueDate: d("2026-12-12"), remarks: "Approve CHA payment request for Lotus Clearing & Forwarding.", status: "OPEN", assignedToId: usersByUsername["arjun.mehta"].id, createdById: admin.id } });

  const notificationSeed = [
    { entityType: "Booking", entityId: bookings.B1.id, channel: "WHATSAPP" as const, recipient: "+91 98200 11223", message: "Your shipment ENQ/2026/0001 has sailed on MSC AURORA V.026W." },
    { entityType: "Booking", entityId: bookings.B3.id, channel: "EMAIL" as const, recipient: "omar.alfarsi@bluewave-electronics.example", message: "DO released for your import shipment ENQ/2026/0003." },
    { entityType: "Booking", entityId: bookings.B7.id, channel: "WHATSAPP" as const, recipient: "+91 98200 11223", message: "Your airfreight shipment ENQ/2026/0007 has been delivered." },
  ];
  for (const n of notificationSeed) {
    await prisma.notificationLog.create({ data: { companyId: company.id, ...n, sentById: admin.id } });
  }

  await prisma.backupRequest.create({ data: { companyId: company.id, categories: ["Organizations", "Bookings", "Vouchers"], requestedById: admin.id } });
  await prisma.backupRequest.create({ data: { companyId: company.id, categories: ["Employees", "Salary Payments"], requestedById: usersByUsername["kavya.subramaniam"].id } });

  const bookmarkSeed = [
    { user: "admin", name: "All Shipments", url: "/customer-service/all-shipments" },
    { user: "rohan.deshpande", name: "Sales Leads", url: "/sales/leads" },
    { user: "neha.kulkarni", name: "Pricing Dashboard", url: "/customer-service/pricing-dashboard" },
    { user: "arjun.mehta", name: "All Vouchers", url: "/accounts/vouchers" },
  ];
  for (const b of bookmarkSeed) {
    await prisma.bookmark.create({ data: { companyId: company.id, userId: usersByUsername[b.user].id, name: b.name, url: b.url } });
  }

  const trackingUserSeed = [
    { userName: "priya.nair", displayName: "Priya Nair" },
    { userName: "rohan.deshpande", displayName: "Rohan Deshpande" },
    { userName: "arjun.mehta", displayName: "Arjun Mehta" },
    { userName: "kavya.subramaniam", displayName: "Kavya Subramaniam" },
  ];
  for (const t of trackingUserSeed) {
    await prisma.trackingUser.create({ data: { companyId: company.id, userName: t.userName, displayName: t.displayName, firstName: t.displayName.split(" ")[0], lastName: t.displayName.split(" ").slice(-1)[0] } });
  }

  await prisma.auditLog.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B1.id, action: "CREATE", changedById: usersByUsername["rohan.deshpande"].id, remarks: "Enquiry created." } });
  await prisma.auditLog.create({ data: { companyId: company.id, entityType: "Booking", entityId: bookings.B1.id, action: "STATUS_CHANGE", changedById: usersByUsername["priya.nair"].id, remarks: "Enquiry confirmed and converted to shipment." } });
  await prisma.auditLog.create({ data: { companyId: company.id, entityType: "Voucher", entityId: salesInvoice1.id, action: "CREATE", changedById: usersByUsername["arjun.mehta"].id, remarks: "Sales invoice posted." } });
  await prisma.auditLog.create({ data: { companyId: company.id, entityType: "Organization", entityId: orgs.ACME.id, action: "UPDATE", changedById: usersByUsername["rohan.deshpande"].id, remarks: "Credit limit revised to USD 50,000." } });

  console.log("Comments, follow-ups, notifications, backups, bookmarks, tracking users & audit log seeded.");

  console.log("\nSeed complete.");
  console.log(`Company: ${company.name} (${company.code})`);
  console.log("Login: admin / admin123 (also: priya.nair, arjun.mehta, rohan.deshpande, neha.kulkarni, kavya.subramaniam, vikram.rathi, fatima.alsuwaidi / admin123)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
