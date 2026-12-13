import { QuotationDetailContent } from "@/components/quotations/QuotationDetailContent";

export default async function QuotationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <QuotationDetailContent id={id} />;
}
