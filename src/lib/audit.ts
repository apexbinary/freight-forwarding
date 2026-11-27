import { prisma } from "@/lib/prisma";

export async function recordAudit(params: {
  companyId: string;
  entityType: string;
  entityId: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "STATUS_CHANGE";
  changedById: string;
  diff?: unknown;
  remarks?: string;
}) {
  await prisma.auditLog.create({
    data: {
      companyId: params.companyId,
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      changedById: params.changedById,
      diff: params.diff === undefined ? undefined : (params.diff as object),
      remarks: params.remarks,
    },
  });
}
