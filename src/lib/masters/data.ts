import { prisma } from "@/lib/prisma";

export type MasterRow = Record<string, string | number | null> & { id: string };

function fmtDate(d: Date | null | undefined) {
  return d ? d.toISOString().slice(0, 10) : null;
}

export async function listMasterRows(key: string, companyId: string): Promise<MasterRow[]> {
  switch (key) {
    case "countries": {
      const rows = await prisma.country.findMany({ orderBy: { name: "asc" } });
      return rows.map((r) => ({ id: r.id, name: r.name, iso2: r.iso2, iso3: r.iso3 }));
    }
    case "cities": {
      const rows = await prisma.city.findMany({ include: { country: true }, orderBy: { name: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        countryName: r.country.name,
        stateCode: r.stateCode ?? null,
      }));
    }
    case "currencies": {
      const rows = await prisma.currency.findMany({ orderBy: { code: "asc" } });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, symbol: r.symbol ?? null }));
    }
    case "container-types": {
      const rows = await prisma.containerType.findMany({ orderBy: { isoCode: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        isoCode: r.isoCode,
        name: r.name,
        teu: r.teu.toString(),
        group: r.group ?? null,
      }));
    }
    case "locations": {
      const rows = await prisma.location.findMany({ include: { country: true }, orderBy: { code: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        type: r.type,
        code: r.code,
        name: r.name,
        countryName: r.country.name,
        status: r.status,
      }));
    }
    case "commodities": {
      const rows = await prisma.commodity.findMany({ where: { companyId }, orderBy: { description: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        description: r.description,
        hsCode: r.hsCode ?? null,
        category: r.category ?? null,
        status: r.status,
      }));
    }
    case "charge-masters": {
      const rows = await prisma.chargeMaster.findMany({ where: { companyId }, orderBy: { code: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        basis: r.basis,
        status: r.status,
      }));
    }
    case "chart-of-accounts": {
      const rows = await prisma.chartOfAccount.findMany({ where: { companyId }, orderBy: { code: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        type: r.type,
        status: r.status,
      }));
    }
    case "edi-formats": {
      const rows = await prisma.ediFormat.findMany({ where: { companyId }, orderBy: { code: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        country: r.country ?? null,
        status: r.status,
      }));
    }
    case "vessels": {
      const rows = await prisma.vessel.findMany({ where: { companyId }, orderBy: { name: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        imoNumber: r.imoNumber ?? null,
        flag: r.flag ?? null,
        status: r.status,
      }));
    }
    case "voyages": {
      const rows = await prisma.voyage.findMany({
        where: { vessel: { companyId } },
        include: { vessel: true, pol: true, pod: true },
        orderBy: { voyageNo: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        vesselName: r.vessel.name,
        voyageNo: r.voyageNo,
        polName: r.pol.code,
        podName: r.pod.code,
        etd: fmtDate(r.etd),
        eta: fmtDate(r.eta),
      }));
    }
    case "employees": {
      const rows = await prisma.employee.findMany({ where: { companyId }, orderBy: { employeeCode: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        employeeCode: r.employeeCode,
        name: r.name,
        designation: r.designation ?? null,
        department: r.department ?? null,
        status: r.status,
      }));
    }
    default:
      return [];
  }
}

export async function listMasterRawRecords(
  key: string,
  companyId: string
): Promise<Record<string, Record<string, unknown>>> {
  const out: Record<string, Record<string, unknown>> = {};

  switch (key) {
    case "countries": {
      const rows = await prisma.country.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "cities": {
      const rows = await prisma.city.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "currencies": {
      const rows = await prisma.currency.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "container-types": {
      const rows = await prisma.containerType.findMany();
      for (const r of rows) out[r.id] = { ...r, teu: r.teu.toString() };
      break;
    }
    case "locations": {
      const rows = await prisma.location.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "commodities": {
      const rows = await prisma.commodity.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "charge-masters": {
      const rows = await prisma.chargeMaster.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "chart-of-accounts": {
      const rows = await prisma.chartOfAccount.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "edi-formats": {
      const rows = await prisma.ediFormat.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "vessels": {
      const rows = await prisma.vessel.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "voyages": {
      const rows = await prisma.voyage.findMany({ where: { vessel: { companyId } } });
      for (const r of rows) out[r.id] = { ...r, etd: fmtDate(r.etd), eta: fmtDate(r.eta) };
      break;
    }
    case "employees": {
      const rows = await prisma.employee.findMany({ where: { companyId } });
      for (const r of rows)
        out[r.id] = {
          ...r,
          joiningDate: fmtDate(r.joiningDate),
          monthlySalary: r.monthlySalary?.toString() ?? null,
        };
      break;
    }
  }

  return out;
}

export async function getMasterRecord(key: string, id: string): Promise<Record<string, unknown> | null> {
  switch (key) {
    case "countries":
      return prisma.country.findUnique({ where: { id } });
    case "cities":
      return prisma.city.findUnique({ where: { id } });
    case "currencies":
      return prisma.currency.findUnique({ where: { id } });
    case "container-types": {
      const r = await prisma.containerType.findUnique({ where: { id } });
      return r ? { ...r, teu: r.teu.toString() } : null;
    }
    case "locations":
      return prisma.location.findUnique({ where: { id } });
    case "commodities":
      return prisma.commodity.findUnique({ where: { id } });
    case "charge-masters":
      return prisma.chargeMaster.findUnique({ where: { id } });
    case "chart-of-accounts":
      return prisma.chartOfAccount.findUnique({ where: { id } });
    case "edi-formats":
      return prisma.ediFormat.findUnique({ where: { id } });
    case "vessels":
      return prisma.vessel.findUnique({ where: { id } });
    case "voyages": {
      const r = await prisma.voyage.findUnique({ where: { id } });
      if (!r) return null;
      return { ...r, etd: fmtDate(r.etd), eta: fmtDate(r.eta) };
    }
    case "employees": {
      const r = await prisma.employee.findUnique({ where: { id } });
      if (!r) return null;
      return { ...r, joiningDate: fmtDate(r.joiningDate), monthlySalary: r.monthlySalary?.toString() ?? null };
    }
    default:
      return null;
  }
}
