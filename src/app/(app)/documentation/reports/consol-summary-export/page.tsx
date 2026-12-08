import { ConsolSummaryReport } from "@/components/documentation/ConsolSummaryReport";
import type { RawSearchParams } from "@/lib/filters/searchParams";

export default function ConsolSummaryExportPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return <ConsolSummaryReport searchParams={searchParams} exportOnly={true} title="Consol Summary Report (Export)" />;
}
