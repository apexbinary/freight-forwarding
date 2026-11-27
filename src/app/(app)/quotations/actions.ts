"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import type { QuotationStatus } from "@/generated/prisma/client";

export async function changeQuotationStatus(quotationId: string, formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("UNAUTHENTICATED");

  const status = String(formData.get("status") ?? "") as QuotationStatus;
  if (!status) return;

  await prisma.quotation.update({ where: { id: quotationId }, data: { status } });

  await recordAudit({
    companyId: session.companyId,
    entityType: "Quotation",
    entityId: quotationId,
    action: "STATUS_CHANGE",
    changedById: session.userId,
    remarks: `Status -> ${status}`,
  });

  revalidatePath(`/quotations/list/${quotationId}`);
}
