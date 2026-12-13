import { AiExtractionDetailContent } from "@/components/documentation/AiExtractionDetailContent";

export default async function AiExtractionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AiExtractionDetailContent id={id} />;
}
