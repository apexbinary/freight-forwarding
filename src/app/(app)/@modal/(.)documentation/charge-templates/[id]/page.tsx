import { ChargeTemplateDetailContent } from "@/components/documentation/ChargeTemplateDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedChargeTemplateModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <ChargeTemplateDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
