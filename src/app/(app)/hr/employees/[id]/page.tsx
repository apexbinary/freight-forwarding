import { EmployeeDetailContent } from "@/components/hr/EmployeeDetailContent";

export default async function EmployeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EmployeeDetailContent id={id} />;
}
