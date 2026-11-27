import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { EnquiryForm } from "@/components/bookings/EnquiryForm";
import { createEnquiry } from "../../../bookings/actions";

export default async function NewEnquiryPage() {
  const session = await getSession();
  if (!session) return null;

  const [organizations, locations] = await Promise.all([
    prisma.organization.findMany({ where: { companyId: session.companyId }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ orderBy: { code: "asc" } }),
  ]);

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Create Enquiry</h1>
      <EnquiryForm
        action={createEnquiry}
        organizations={organizations.map((o) => ({ value: o.id, label: `${o.name} (${o.code})` }))}
        locations={locations.map((l) => ({ value: l.id, label: `${l.code} — ${l.name}` }))}
      />
    </div>
  );
}
