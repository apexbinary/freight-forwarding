import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { OrganizationForm } from "@/components/masters/OrganizationForm";
import { createOrganization } from "../actions";

export default async function NewOrganizationPage() {
  const session = await getSession();
  if (!session) return null;

  const [branches, organizationGroups, ports] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organizationGroup.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { code: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Create Organization</h1>
      <OrganizationForm
        action={createOrganization}
        branches={branches.map((b) => ({ value: b.id, label: b.name }))}
        organizationGroups={organizationGroups.map((g) => ({ value: g.id, label: g.name }))}
        ports={ports.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` }))}
      />
    </div>
  );
}
