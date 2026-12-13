import { BookingDetailContent } from "@/components/bookings/BookingDetailContent";
import { DetailModal } from "@/components/common/DetailModal";

export default async function InterceptedBookingModal({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <DetailModal>
      <BookingDetailContent id={id} showBackLink={false} />
    </DetailModal>
  );
}
