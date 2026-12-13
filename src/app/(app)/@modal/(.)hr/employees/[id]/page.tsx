import { EmployeeDetailContent } from "@/components/hr/EmployeeDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedEmployeeModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <EmployeeDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
