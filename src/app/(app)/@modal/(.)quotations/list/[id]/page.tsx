import { QuotationDetailContent } from "@/components/quotations/QuotationDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedQuotationModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <QuotationDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
