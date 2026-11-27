import { prisma } from "@/lib/prisma";

// Fixed account-code roles the auto-posting logic looks up by. A tenant
// must create these codes in Chart of Accounts (Masters) before posting —
// deliberately simple (no per-voucher account picker), matching the "simple
// GL" scope: this is not a configurable posting-rules engine.
const GL_ROLE_CODE = {
  AR: "AR",
  AP: "AP",
  SALES: "SALES",
  COGS: "COGS",
  CASH: "CASH",
} as const;

async function getAccount(companyId: string, code: string) {
  return prisma.chartOfAccount.findFirst({ where: { companyId, code } });
}

export type PostResult = { ok: true } | { ok: false; error: string };

export async function postVoucherToGL(companyId: string, voucherId: string): Promise<PostResult> {
  const existing = await prisma.gLEntry.findFirst({ where: { voucherId } });
  if (existing) return { ok: true }; // already posted, idempotent

  const voucher = await prisma.voucher.findUniqueOrThrow({ where: { id: voucherId } });

  let debitCode: string;
  let creditCode: string;
  switch (voucher.jtmCode) {
    case "SALES_INVOICE":
      debitCode = GL_ROLE_CODE.AR;
      creditCode = GL_ROLE_CODE.SALES;
      break;
    case "PURCHASE_INVOICE":
      debitCode = GL_ROLE_CODE.COGS;
      creditCode = GL_ROLE_CODE.AP;
      break;
    case "RECEIPT_VOUCHER":
      debitCode = GL_ROLE_CODE.CASH;
      creditCode = GL_ROLE_CODE.AR;
      break;
    case "PAYMENT_VOUCHER":
      debitCode = GL_ROLE_CODE.AP;
      creditCode = GL_ROLE_CODE.CASH;
      break;
  }

  const [debitAccount, creditAccount] = await Promise.all([
    getAccount(companyId, debitCode),
    getAccount(companyId, creditCode),
  ]);
  if (!debitAccount || !creditAccount) {
    return {
      ok: false,
      error: `Chart of Accounts is missing required account code(s) (${debitCode}/${creditCode}). Set them up under Masters → Chart of Accounts first.`,
    };
  }

  await prisma.$transaction([
    prisma.gLEntry.create({
      data: {
        companyId,
        voucherId,
        accountId: debitAccount.id,
        debit: voucher.amount,
        credit: 0,
        remarks: `${voucher.voucherNo} — Dr`,
      },
    }),
    prisma.gLEntry.create({
      data: {
        companyId,
        voucherId,
        accountId: creditAccount.id,
        debit: 0,
        credit: voucher.amount,
        remarks: `${voucher.voucherNo} — Cr`,
      },
    }),
  ]);

  return { ok: true };
}

export async function unpostVoucherFromGL(voucherId: string): Promise<void> {
  await prisma.gLEntry.deleteMany({ where: { voucherId } });
}
