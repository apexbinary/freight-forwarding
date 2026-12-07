import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { OrganizationForm } from "@/components/masters/OrganizationForm";
import { updateOrganization } from "../../actions";

export default async function EditOrganizationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) notFound();

  const org = await prisma.organization.findFirst({
    where: { id, companyId: session.companyId },
    include: { categories: true },
  });
  if (!org) notFound();

  const [branches, organizationGroups, ports] = await Promise.all([
    prisma.branch.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.organizationGroup.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { status: "ACTIVE" }, orderBy: { code: "asc" } }),
  ]);

  const boundAction = updateOrganization.bind(null, id);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Edit Organization — {org.code}</h1>
      <OrganizationForm
        action={boundAction}
        editingCode
        branches={branches.map((b) => ({ value: b.id, label: b.name }))}
        organizationGroups={organizationGroups.map((g) => ({ value: g.id, label: g.name }))}
        ports={ports.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` }))}
        initialValues={{
          code: org.code,
          name: org.name,
          primaryType: org.primaryType,
          website: org.website,
          phone: org.phone,
          email: org.email,
          gstin: org.gstin,
          status: org.status,
          categories: org.categories.map((c) => c.category),

          branchId: org.branchId,
          organizationGroupId: org.organizationGroupId,
          portId: org.portId,
          logoUrl: org.logoUrl,
          vendorCode: org.vendorCode,
          nameLocal: org.nameLocal,
          airlineNumber: org.airlineNumber,
          trackingLink: org.trackingLink,
          blacklistedDate: org.blacklistedDate?.toISOString().slice(0, 10),
          blacklistedReason: org.blacklistedReason,
          isSpecialZone: org.isSpecialZone,
          isTaxExempted: org.isTaxExempted,
          taxRecipientType: org.taxRecipientType,
          taxpayerType: org.taxpayerType,
          isKycRequired: org.isKycRequired,
          kycCompletedDate: org.kycCompletedDate?.toISOString().slice(0, 10),
          kycValidUpto: org.kycValidUpto?.toISOString().slice(0, 10),
          remarks: org.remarks,
        }}
      />
    </div>
  );
}
