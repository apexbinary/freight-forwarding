import { ContainerDetailContent } from "@/components/operations/ContainerDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedContainerModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <ContainerDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
