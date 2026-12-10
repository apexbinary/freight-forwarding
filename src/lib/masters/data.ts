import { prisma } from "@/lib/prisma";
import type { Status } from "@/generated/prisma/client";

export type MasterRow = Record<string, string | number | null> & { id: string };

function fmtDate(d: Date | null | undefined) {
  return d ? d.toISOString().slice(0, 10) : null;
}

export async function listMasterRows(key: string, companyId: string, status?: Status): Promise<MasterRow[]> {
  switch (key) {
    case "countries": {
      const rows = await prisma.country.findMany({ orderBy: { name: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        iso2: r.iso2,
        iso3: r.iso3,
        status: r.status,
        shortName: r.shortName ?? null,
      }));
    }
    case "cities": {
      const rows = await prisma.city.findMany({ include: { country: true }, orderBy: { name: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        code: r.code ?? null,
        name: r.name,
        countryName: r.country.name,
        stateCode: r.stateCode ?? null,
        status: r.status,
      }));
    }
    case "currencies": {
      const rows = await prisma.currency.findMany({ orderBy: { code: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        symbol: r.symbol ?? null,
        status: r.status,
        decimalPlaces: r.decimalPlaces ?? null,
      }));
    }
    case "container-types": {
      const rows = await prisma.containerType.findMany({ orderBy: { isoCode: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        isoCode: r.isoCode,
        name: r.name,
        teu: r.teu.toString(),
        group: r.group ?? null,
        status: r.status,
      }));
    }
    case "locations": {
      const rows = await prisma.location.findMany({
        where: status ? { status } : undefined,
        include: { country: true },
        orderBy: { code: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        type: r.type,
        code: r.code,
        name: r.name,
        countryName: r.country.name,
        status: r.status,
        iataCode: r.iataCode ?? null,
      }));
    }
    case "commodities": {
      const rows = await prisma.commodity.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { description: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        code: r.code ?? null,
        description: r.description,
        hsCode: r.hsCode ?? null,
        category: r.category ?? null,
        status: r.status,
      }));
    }
    case "charge-masters": {
      const rows = await prisma.chargeMaster.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { code: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        basis: r.basis,
        status: r.status,
      }));
    }
    case "chart-of-accounts": {
      const rows = await prisma.chartOfAccount.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { code: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        type: r.type,
        status: r.status,
      }));
    }
    case "edi-formats": {
      const rows = await prisma.ediFormat.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { code: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        country: r.country ?? null,
        status: r.status,
      }));
    }
    case "vessels": {
      const rows = await prisma.vessel.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { name: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        code: r.code ?? null,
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
        status: r.status,
      }));
    }
    case "zones": {
      const rows = await prisma.zone.findMany({ orderBy: { code: "asc" } });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, status: r.status }));
    }
    case "regions": {
      const rows = await prisma.region.findMany({ orderBy: { code: "asc" } });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, status: r.status }));
    }
    case "rate-basis": {
      const rows = await prisma.rateBasis.findMany({ orderBy: { code: "asc" } });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, status: r.status, type: r.type ?? null }));
    }
    case "hs-codes": {
      const rows = await prisma.hsCode.findMany({ orderBy: { code: "asc" } });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        section: r.section ?? null,
        chapter: r.chapter ?? null,
        status: r.status,
      }));
    }
    case "packs": {
      const rows = await prisma.packType.findMany({ orderBy: { code: "asc" } });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, status: r.status }));
    }
    case "divisions": {
      const rows = await prisma.division.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { code: "asc" },
      });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, status: r.status }));
    }
    case "designations": {
      const rows = await prisma.designation.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { name: "asc" },
      });
      return rows.map((r) => ({ id: r.id, code: r.code ?? null, name: r.name, status: r.status }));
    }
    case "categories": {
      const rows = await prisma.categoryMaster.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { code: "asc" },
      });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, status: r.status, master: r.master ?? null }));
    }
    case "organization-groups": {
      const rows = await prisma.organizationGroup.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { code: "asc" },
      });
      return rows.map((r) => ({ id: r.id, code: r.code, name: r.name, type: r.type ?? null, status: r.status }));
    }
    case "clauses": {
      const rows = await prisma.clauseMaster.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { name: "asc" },
      });
      return rows.map((r) => ({ id: r.id, code: r.code ?? null, type: r.type, name: r.name, status: r.status }));
    }
    case "online-tariffs": {
      const rows = await prisma.onlineTariff.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        include: { branch: true, org: true, origin: true, destination: true },
        orderBy: { createdAt: "desc" },
      });
      return rows.map((r) => ({
        id: r.id,
        branchName: r.branch?.name ?? null,
        department: r.department ?? null,
        orgName: r.org?.name ?? null,
        lineNo: r.lineNo ?? null,
        status: r.status,
        description: r.description ?? null,
        ofd: r.ofd ?? null,
        incoTerm: r.incoTerm ?? null,
        unit: r.unit ?? null,
        qtyFrom: r.qtyFrom?.toString() ?? null,
        qtyTo: r.qtyTo?.toString() ?? null,
        originName: r.origin?.name ?? null,
        destinationName: r.destination?.name ?? null,
        sale: r.sale?.toString() ?? null,
        saleMin: r.saleMin?.toString() ?? null,
        saleMax: r.saleMax?.toString() ?? null,
        remarks: r.remarks ?? null,
      }));
    }
    case "activities": {
      const rows = await prisma.activityMaster.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { name: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        type: r.type ?? null,
        department: r.department ?? null,
        status: r.status,
      }));
    }
    case "container-inventory": {
      const rows = await prisma.containerInventory.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        include: { containerType: true, leaseOrganization: true, currency: true },
        orderBy: { containerNo: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        containerNo: r.containerNo,
        containerTypeName: r.containerType.isoCode,
        containerStatus: r.containerStatus,
        leaseOwnType: r.leaseOwnType,
        leaseOrgName: r.leaseOrganization?.name ?? null,
        currencyCode: r.currency?.code ?? null,
        status: r.status,
      }));
    }
    case "storage-slabs": {
      const rows = await prisma.storageSlab.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        include: { chargeMaster: true, branch: true, organization: true },
      });
      return rows.map((r) => ({
        id: r.id,
        chargeDescriptionName: r.chargeMaster.name,
        branchName: r.branch?.name ?? null,
        organizationName: r.organization?.name ?? null,
        fromDay: r.fromDay ?? null,
        toDay: r.toDay ?? null,
        saleRate: r.saleRate?.toString() ?? null,
        status: r.status,
      }));
    }
    case "sales-call-activities": {
      const rows = await prisma.salesCallActivity.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { createdAt: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        displayName: r.displayName,
        status: r.status,
        returnValue: r.returnValue ?? null,
      }));
    }
    case "port-clause-maps": {
      const rows = await prisma.portClauseMap.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        include: { clause: true, port: true },
      });
      return rows.map((r) => ({
        id: r.id,
        portName: `${r.port.code} — ${r.port.name}`,
        clauseName: r.clause.name,
        status: r.status,
      }));
    }
    case "tracking-users": {
      const rows = await prisma.trackingUser.findMany({
        where: { companyId, ...(status ? { status } : {}) },
        orderBy: { displayName: "asc" },
      });
      return rows.map((r) => ({
        id: r.id,
        userName: r.userName,
        displayName: r.displayName,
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
      for (const r of rows) out[r.id] = { ...r, numberToBasic: r.numberToBasic?.toString() ?? null };
      break;
    }
    case "container-types": {
      const rows = await prisma.containerType.findMany();
      for (const r of rows)
        out[r.id] = {
          ...r,
          teu: r.teu.toString(),
          interiorWidthM: r.interiorWidthM?.toString() ?? null,
          interiorHeightM: r.interiorHeightM?.toString() ?? null,
          interiorLengthM: r.interiorLengthM?.toString() ?? null,
          volumeCbm: r.volumeCbm?.toString() ?? null,
          volumeCft: r.volumeCft?.toString() ?? null,
          grossWeightKg: r.grossWeightKg?.toString() ?? null,
          grossWeightLb: r.grossWeightLb?.toString() ?? null,
          tareWeightKg: r.tareWeightKg?.toString() ?? null,
          tareWeightLb: r.tareWeightLb?.toString() ?? null,
          payloadWeightKg: r.payloadWeightKg?.toString() ?? null,
          payloadWeightLb: r.payloadWeightLb?.toString() ?? null,
        };
      break;
    }
    case "locations": {
      const rows = await prisma.location.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "commodities": {
      const rows = await prisma.commodity.findMany({ where: { companyId } });
      for (const r of rows)
        out[r.id] = {
          ...r,
          reeferMinTemp: r.reeferMinTemp?.toString() ?? null,
          reeferMaxTemp: r.reeferMaxTemp?.toString() ?? null,
        };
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
      for (const r of rows)
        out[r.id] = {
          ...r,
          draught: r.draught?.toString() ?? null,
          draughtWeight: r.draughtWeight?.toString() ?? null,
          grossTonnage: r.grossTonnage?.toString() ?? null,
          netTonnage: r.netTonnage?.toString() ?? null,
        };
      break;
    }
    case "voyages": {
      const rows = await prisma.voyage.findMany({ where: { vessel: { companyId } } });
      for (const r of rows) out[r.id] = { ...r, etd: fmtDate(r.etd), eta: fmtDate(r.eta) };
      break;
    }
    case "zones": {
      const rows = await prisma.zone.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "regions": {
      const rows = await prisma.region.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "rate-basis": {
      const rows = await prisma.rateBasis.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "hs-codes": {
      const rows = await prisma.hsCode.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "packs": {
      const rows = await prisma.packType.findMany();
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "divisions": {
      const rows = await prisma.division.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "designations": {
      const rows = await prisma.designation.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "categories": {
      const rows = await prisma.categoryMaster.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "organization-groups": {
      const rows = await prisma.organizationGroup.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "clauses": {
      const rows = await prisma.clauseMaster.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "online-tariffs": {
      const rows = await prisma.onlineTariff.findMany({ where: { companyId } });
      for (const r of rows)
        out[r.id] = {
          ...r,
          qtyFrom: r.qtyFrom?.toString() ?? null,
          qtyTo: r.qtyTo?.toString() ?? null,
          sale: r.sale?.toString() ?? null,
          saleMin: r.saleMin?.toString() ?? null,
          saleMax: r.saleMax?.toString() ?? null,
        };
      break;
    }
    case "activities": {
      const rows = await prisma.activityMaster.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "container-inventory": {
      const rows = await prisma.containerInventory.findMany({ where: { companyId } });
      for (const r of rows)
        out[r.id] = {
          ...r,
          purchaseDate: fmtDate(r.purchaseDate),
          onHireDate: fmtDate(r.onHireDate),
          offHireDate: fmtDate(r.offHireDate),
          leaseAmount: r.leaseAmount?.toString() ?? null,
          tareWeightKg: r.tareWeightKg?.toString() ?? null,
        };
      break;
    }
    case "storage-slabs": {
      const rows = await prisma.storageSlab.findMany({ where: { companyId } });
      for (const r of rows)
        out[r.id] = {
          ...r,
          effectiveDate: fmtDate(r.effectiveDate),
          expiryDate: fmtDate(r.expiryDate),
          saleRate: r.saleRate?.toString() ?? null,
          saleMinimum: r.saleMinimum?.toString() ?? null,
          volume: r.volume?.toString() ?? null,
          grossWeightTons: r.grossWeightTons?.toString() ?? null,
        };
      break;
    }
    case "sales-call-activities": {
      const rows = await prisma.salesCallActivity.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "port-clause-maps": {
      const rows = await prisma.portClauseMap.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r };
      break;
    }
    case "tracking-users": {
      const rows = await prisma.trackingUser.findMany({ where: { companyId } });
      for (const r of rows) out[r.id] = { ...r, dateOfBirth: fmtDate(r.dateOfBirth) };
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
    case "currencies": {
      const r = await prisma.currency.findUnique({ where: { id } });
      return r ? { ...r, numberToBasic: r.numberToBasic?.toString() ?? null } : null;
    }
    case "container-types": {
      const r = await prisma.containerType.findUnique({ where: { id } });
      return r
        ? {
            ...r,
            teu: r.teu.toString(),
            interiorWidthM: r.interiorWidthM?.toString() ?? null,
            interiorHeightM: r.interiorHeightM?.toString() ?? null,
            interiorLengthM: r.interiorLengthM?.toString() ?? null,
            volumeCbm: r.volumeCbm?.toString() ?? null,
            volumeCft: r.volumeCft?.toString() ?? null,
            grossWeightKg: r.grossWeightKg?.toString() ?? null,
            grossWeightLb: r.grossWeightLb?.toString() ?? null,
            tareWeightKg: r.tareWeightKg?.toString() ?? null,
            tareWeightLb: r.tareWeightLb?.toString() ?? null,
            payloadWeightKg: r.payloadWeightKg?.toString() ?? null,
            payloadWeightLb: r.payloadWeightLb?.toString() ?? null,
          }
        : null;
    }
    case "locations":
      return prisma.location.findUnique({ where: { id } });
    case "commodities": {
      const r = await prisma.commodity.findUnique({ where: { id } });
      return r
        ? { ...r, reeferMinTemp: r.reeferMinTemp?.toString() ?? null, reeferMaxTemp: r.reeferMaxTemp?.toString() ?? null }
        : null;
    }
    case "charge-masters":
      return prisma.chargeMaster.findUnique({ where: { id } });
    case "chart-of-accounts":
      return prisma.chartOfAccount.findUnique({ where: { id } });
    case "edi-formats":
      return prisma.ediFormat.findUnique({ where: { id } });
    case "vessels": {
      const r = await prisma.vessel.findUnique({ where: { id } });
      return r
        ? {
            ...r,
            draught: r.draught?.toString() ?? null,
            draughtWeight: r.draughtWeight?.toString() ?? null,
            grossTonnage: r.grossTonnage?.toString() ?? null,
            netTonnage: r.netTonnage?.toString() ?? null,
          }
        : null;
    }
    case "voyages": {
      const r = await prisma.voyage.findUnique({ where: { id } });
      if (!r) return null;
      return { ...r, etd: fmtDate(r.etd), eta: fmtDate(r.eta) };
    }
    case "zones":
      return prisma.zone.findUnique({ where: { id } });
    case "regions":
      return prisma.region.findUnique({ where: { id } });
    case "rate-basis":
      return prisma.rateBasis.findUnique({ where: { id } });
    case "hs-codes":
      return prisma.hsCode.findUnique({ where: { id } });
    case "packs":
      return prisma.packType.findUnique({ where: { id } });
    case "divisions":
      return prisma.division.findUnique({ where: { id } });
    case "designations":
      return prisma.designation.findUnique({ where: { id } });
    case "categories":
      return prisma.categoryMaster.findUnique({ where: { id } });
    case "organization-groups":
      return prisma.organizationGroup.findUnique({ where: { id } });
    case "clauses":
      return prisma.clauseMaster.findUnique({ where: { id } });
    case "online-tariffs": {
      const r = await prisma.onlineTariff.findUnique({ where: { id } });
      return r
        ? {
            ...r,
            qtyFrom: r.qtyFrom?.toString() ?? null,
            qtyTo: r.qtyTo?.toString() ?? null,
            sale: r.sale?.toString() ?? null,
            saleMin: r.saleMin?.toString() ?? null,
            saleMax: r.saleMax?.toString() ?? null,
          }
        : null;
    }
    default:
      return null;
  }
}
