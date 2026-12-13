import { RoleDetailContent } from "@/components/administrator/RoleDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedRoleModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <RoleDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
