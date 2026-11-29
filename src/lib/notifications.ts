import { prisma } from "@/lib/prisma";

export async function getRecentNotifications(companyId: string) {
  const [items, total] = await Promise.all([
    prisma.notificationLog.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.notificationLog.count({ where: { companyId } }),
  ]);

  return { items, total };
}
