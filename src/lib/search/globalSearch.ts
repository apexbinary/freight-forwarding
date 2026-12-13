"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export type SearchResult = {
  type: "Booking" | "Organization" | "Employee";
  id: string;
  label: string;
  sublabel: string;
  href: string;
};

export async function globalSearch(rawQuery: string): Promise<SearchResult[]> {
  const session = await getSession();
  const query = rawQuery.trim();
  if (!session || query.length < 2) return [];

  const insensitive = { contains: query, mode: "insensitive" as const };

  const [bookings, organizations, employees] = await Promise.all([
    prisma.booking.findMany({
      where: {
        companyId: session.companyId,
        OR: [{ enquiryNo: insensitive }, { shipmentNo: insensitive }, { jobNo: insensitive }, { hblNo: insensitive }, { mblNo: insensitive }],
      },
      include: { clientOrg: true },
      take: 5,
      orderBy: { updatedAt: "desc" },
    }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, OR: [{ name: insensitive }, { code: insensitive }] },
      take: 5,
      orderBy: { name: "asc" },
    }),
    prisma.employee.findMany({
      where: { companyId: session.companyId, OR: [{ name: insensitive }, { employeeCode: insensitive }] },
      take: 5,
      orderBy: { name: "asc" },
    }),
  ]);

  const results: SearchResult[] = [
    ...bookings.map((b) => ({
      type: "Booking" as const,
      id: b.id,
      label: b.jobNo ?? b.shipmentNo ?? b.enquiryNo,
      sublabel: b.clientOrg.name,
      href: `/bookings/${b.id}`,
    })),
    ...organizations.map((o) => ({
      type: "Organization" as const,
      id: o.id,
      label: o.name,
      sublabel: o.code,
      href: `/masters/organizations/${o.id}`,
    })),
    ...employees.map((e) => ({
      type: "Employee" as const,
      id: e.id,
      label: e.name,
      sublabel: e.employeeCode,
      href: `/hr/employees/${e.id}`,
    })),
  ];

  return results;
}
