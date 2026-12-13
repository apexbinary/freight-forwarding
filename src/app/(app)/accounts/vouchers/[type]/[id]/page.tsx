import { VoucherDetailContent } from "@/components/accounts/VoucherDetailContent";

export default async function VoucherDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  return <VoucherDetailContent type={type} id={id} />;
}
