import { OrganizationDetailContent } from "@/components/masters/OrganizationDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedOrganizationModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <OrganizationDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
