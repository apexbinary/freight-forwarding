import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DetailHeader } from "@/components/detail/DetailHeader";
import { ChargeTemplateModal } from "@/components/documentation/ChargeTemplateModal";
import { addChargeTemplateLine, deleteChargeTemplateLine, updateChargeTemplate } from "@/app/(app)/documentation/actions";

export async function ChargeTemplateDetailContent({ id, showBackLink = true }: { id: string; showBackLink?: boolean }) {
  const session = await getSession();
  if (!session) notFound();

  const template = await prisma.chargeTemplate.findFirst({
    where: { id, companyId: session.companyId },
    include: {
      branch: true,
      clientOrg: true,
      lines: { include: { chargeMaster: true, currency: true } },
    },
  });
  if (!template) notFound();

  const [branches, clients, chargeMasters, currencies] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organization.findMany({
      where: { companyId: session.companyId, categories: { some: { category: "CLIENT" } } },
      orderBy: { name: "asc" },
    }),
    prisma.chargeMaster.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.currency.findMany({ orderBy: { code: "asc" } }),
  ]);

  const boundAddLine = addChargeTemplateLine.bind(null, template.id);
  const boundUpdate = updateChargeTemplate.bind(null, template.id);

  return (
    <div>
      <DetailHeader
        title={template.name}
        subtitle={[template.branch?.name, template.clientOrg?.name].filter(Boolean).join(" · ")}
        backHref="/documentation/charge-templates"
        showBackLink={showBackLink}
        editSlot={
          <ChargeTemplateModal
            mode="edit"
            action={boundUpdate}
            triggerLabel="Edit"
            triggerClassName="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
            branches={branches.map((b) => ({ value: b.id, label: b.name }))}
            clients={clients.map((c) => ({ value: c.id, label: c.name }))}
            initialValues={{
              name: template.name,
              branchId: template.branchId,
              clientOrgId: template.clientOrgId,
              status: template.status,
            }}
          />
        }
        status={template.status}
      />

      <h2 className="mb-2 text-sm font-semibold text-text">Charge Lines</h2>
      <form action={boundAddLine} className="mb-4 flex max-w-3xl flex-wrap gap-2">
        <select name="chargeMasterId" required defaultValue="">
          <option value="" disabled>
            Charge…
          </option>
          {chargeMasters.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="currencyId" required defaultValue="">
          <option value="" disabled>
            Currency…
          </option>
          {currencies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}
            </option>
          ))}
        </select>
        <input name="qty" type="number" step="0.01" placeholder="Qty" defaultValue="1" className="w-20" />
        <input name="saleRate" type="number" step="0.01" placeholder="Sale Rate" className="w-28" />
        <input name="costRate" type="number" step="0.01" placeholder="Cost Rate" className="w-28" />
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm text-white">
          Add Line
        </button>
      </form>

      <ul className="max-w-3xl space-y-1 text-sm">
        {template.lines.length === 0 && <li className="text-text-faint">No charge lines yet.</li>}
        {template.lines.map((l) => (
          <li key={l.id} className="flex items-center justify-between rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <span>
              {l.chargeMaster.name} · {l.currency.code} {l.qty.toString()} × Sale {l.saleRate.toString()} / Cost {l.costRate.toString()}
            </span>
            <form action={deleteChargeTemplateLine.bind(null, l.id)}>
              <button type="submit" className="text-danger hover:underline">
                Remove
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
