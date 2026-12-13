import { OrganizationDetailContent } from "@/components/masters/OrganizationDetailContent";

export default async function OrganizationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrganizationDetailContent id={id} />;
}
