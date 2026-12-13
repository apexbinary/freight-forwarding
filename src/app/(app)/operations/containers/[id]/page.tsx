import { ContainerDetailContent } from "@/components/operations/ContainerDetailContent";

export default async function ContainerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ContainerDetailContent id={id} />;
}
