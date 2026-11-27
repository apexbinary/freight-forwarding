// Generic container-EDI CSV export. The exact wire syntax of any real
// customs/agent EDI format (XML/EDIFACT/CSV) was never obtained during
// analysis — 01-fresa-analysis-notes.md §4.3/§9 explicitly flags this as
// structurally blocked. This renders the generic field model that *was*
// confirmed (core fields + a flexible extension slot) as CSV, which is a
// reasonable generic interchange format — not a reproduction of any real
// vendor's proprietary syntax.

type ContainerEdiRow = {
  containerNo: string | null;
  sealNo: string | null;
  isoCode: string | null;
  pcs: number | null;
  grossWeight: string | null;
  vesselVisit: string | null;
  outboundVesselVisit: string | null;
  operatorCode: string | null;
  shippingStatusCode: string | null;
  loadStatus: string | null;
  vesselBayLocation: string | null;
  cfsOperator: string | null;
  transitCode: string | null;
  departureMode: string | null;
  declaredSealNumber1: string | null;
  declaredSealNumber2: string | null;
  declaredSealNumber3: string | null;
  temp: string | null;
  tempUom: string | null;
  imcoClass: string | null;
  vgm: string | null;
  vgmDate: string | null;
  vgmParty: string | null;
  bookingNo: string | null;
  boxAgentName: string | null;
  railOperatorCode: string | null;
};

const COLUMNS: { key: keyof ContainerEdiRow; header: string }[] = [
  { key: "containerNo", header: "ContainerNo" },
  { key: "sealNo", header: "SealNo" },
  { key: "isoCode", header: "Eqptype" },
  { key: "pcs", header: "Pcs" },
  { key: "grossWeight", header: "Grosswgtinit" },
  { key: "vesselVisit", header: "Vslvisit" },
  { key: "outboundVesselVisit", header: "Outvslvisit" },
  { key: "operatorCode", header: "Opr" },
  { key: "shippingStatusCode", header: "Shippingstatuscode" },
  { key: "loadStatus", header: "Loadstatus" },
  { key: "vesselBayLocation", header: "Vesselbaylocation" },
  { key: "cfsOperator", header: "CFSOper" },
  { key: "transitCode", header: "Transitcode" },
  { key: "departureMode", header: "Departuremode" },
  { key: "declaredSealNumber1", header: "Declaredsealnumber1" },
  { key: "declaredSealNumber2", header: "Declaredsealnumber2" },
  { key: "declaredSealNumber3", header: "Declaredsealnumber3" },
  { key: "temp", header: "Temp" },
  { key: "tempUom", header: "TempUOM" },
  { key: "imcoClass", header: "IMCOs" },
  { key: "vgm", header: "VGM" },
  { key: "vgmDate", header: "VGMDate" },
  { key: "vgmParty", header: "VGMParty" },
  { key: "bookingNo", header: "Bookingno" },
  { key: "boxAgentName", header: "Boxagentname" },
  { key: "railOperatorCode", header: "RailOperatorCode" },
];

function csvEscape(value: string) {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function buildEdiCsv(rows: ContainerEdiRow[]): string {
  const header = COLUMNS.map((c) => c.header).join(",");
  const lines = rows.map((row) =>
    COLUMNS.map((c) => csvEscape(String(row[c.key] ?? ""))).join(",")
  );
  return [header, ...lines].join("\n");
}
