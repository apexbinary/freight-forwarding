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

  const boundAction = updateOrganization.bind(null, id);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Edit Organization — {org.code}</h1>
      <OrganizationForm
        action={boundAction}
        editingCode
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
        }}
      />
    </div>
  );
}
