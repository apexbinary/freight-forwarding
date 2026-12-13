import { prisma } from "@/lib/prisma";
import type { Department } from "@/generated/prisma/client";

export type OverviewDashboard = {
  tiles: {
    enquiriesThisMonth: number;
    activeShipments: number;
    openJobs: number;
    pendingQuotations: number;
    activeClients: number;
    activeEmployees: number;
    upcomingArrivals: number;
    pendingLeaveRequests: number;
  };
  departmentCounts: { department: Department; count: number }[];
  recentBookings: {
    id: string;
    enquiryNo: string;
    clientName: string;
    department: Department;
    status: string;
    date: Date;
  }[];
  upcomingEtas: {
    id: string;
    reference: string;
    clientName: string;
    pol: string | null;
    pod: string | null;
    eta: Date;
  }[];
};

export async function getOverviewDashboard(companyId: string): Promise<OverviewDashboard> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const [
    enquiriesThisMonth,
    activeShipments,
    openJobs,
    pendingQuotations,
    activeClients,
    activeEmployees,
    upcomingArrivals,
    pendingLeaveRequests,
    departmentGroups,
    recentBookingsRaw,
    upcomingEtasRaw,
  ] = await Promise.all([
    prisma.booking.count({ where: { companyId, enquiryDate: { gte: monthStart } } }),
    prisma.booking.count({ where: { companyId, shipmentNo: { not: null }, jobNo: null } }),
    prisma.booking.count({ where: { companyId, jobNo: { not: null } } }),
    prisma.quotation.count({ where: { companyId, status: "CREATED" } }),
    prisma.organization.count({
      where: { companyId, status: "ACTIVE", categories: { some: { category: "CLIENT" } } },
    }),
    prisma.employee.count({ where: { companyId, status: "ACTIVE" } }),
    prisma.booking.count({ where: { companyId, eta: { gte: now, lte: in14Days } } }),
    prisma.leaveRequest.count({ where: { companyId, status: "PENDING" } }),
    prisma.booking.groupBy({
      by: ["department"],
      where: { companyId, enquiryDate: { gte: monthStart } },
      _count: { _all: true },
    }),
    prisma.booking.findMany({
      where: { companyId },
      include: { clientOrg: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.booking.findMany({
      where: { companyId, eta: { gte: now }, shipmentNo: { not: null } },
      include: { clientOrg: true, pol: true, pod: true },
      orderBy: { eta: "asc" },
      take: 6,
    }),
  ]);

  return {
    tiles: {
      enquiriesThisMonth,
      activeShipments,
      openJobs,
      pendingQuotations,
      activeClients,
      activeEmployees,
      upcomingArrivals,
      pendingLeaveRequests,
    },
    departmentCounts: departmentGroups
      .map((g) => ({ department: g.department, count: g._count._all }))
      .sort((a, b) => b.count - a.count),
    recentBookings: recentBookingsRaw.map((b) => ({
      id: b.id,
      enquiryNo: b.enquiryNo,
      clientName: b.clientOrg.name,
      department: b.department,
      status: b.jobNo ? "Job" : b.shipmentNo ? "Shipment" : b.enquiryStatus,
      date: b.createdAt,
    })),
    upcomingEtas: upcomingEtasRaw.map((b) => ({
      id: b.id,
      reference: b.shipmentNo ?? b.enquiryNo,
      clientName: b.clientOrg.name,
      pol: b.pol?.code ?? null,
      pod: b.pod?.code ?? null,
      eta: b.eta!,
    })),
  };
}
