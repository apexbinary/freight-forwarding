import { ChargeTemplateDetailContent } from "@/components/documentation/ChargeTemplateDetailContent";

export default async function ChargeTemplateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ChargeTemplateDetailContent id={id} />;
}
