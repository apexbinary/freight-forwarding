import { ConsolSummaryReport } from "@/components/documentation/ConsolSummaryReport";
import type { RawSearchParams } from "@/lib/filters/searchParams";

export default function ConsolSummaryPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return <ConsolSummaryReport searchParams={searchParams} exportOnly={false} title="Consol Summary Report" />;
}
