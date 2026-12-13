import { RoleDetailContent } from "@/components/administrator/RoleDetailContent";

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RoleDetailContent id={id} />;
}
