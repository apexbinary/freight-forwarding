import { VoucherDetailContent } from "@/components/accounts/VoucherDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedVoucherModal({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  return (
    <DetailModal>
      <VoucherDetailContent type={type} id={id} showBackLink={false} />
    </DetailModal>
  );
}
