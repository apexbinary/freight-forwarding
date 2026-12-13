import { AiExtractionDetailContent } from "@/components/documentation/AiExtractionDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedAiExtractionModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <AiExtractionDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
