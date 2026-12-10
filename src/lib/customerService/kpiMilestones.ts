// 04-reference-field-inventory.md R9 "KPI Report for Shipment and Job" — the
// 23 confirmed milestone checkpoints (a filled date = completed), shared
// between R9 (KPI Report) and R10 (KPI Status with Shipment and Job
// details), both reading/writing the same BookingKpi row.
export const KPI_MILESTONES = [
  { key: "sendRoutingToAgent", label: "Send Routing To Agent" },
  { key: "loadingStuffingStatusFollowed", label: "Loading/Stuffing Status to be followed with agent" },
  { key: "draftsReceivedFromAgent", label: "Drafts Received From Agent" },
  { key: "draftSentToConsigneeForApproval", label: "Draft Sent to Consignee for Approval" },
  { key: "draftApprovalReceivedFromConsignee", label: "Draft Approval Received from Consignee" },
  { key: "draftConfirmedToAgent", label: "Draft Confirmed to Agent" },
  { key: "checkVesselAtdSob", label: "Check Vessel ATD/SOB" },
  { key: "firstUpdateToConsignee", label: "1st Update to Consignee" },
  { key: "preAlertDocsReceivedWithInvoice", label: "Pre-Alert Documents Received with Invoice" },
  { key: "checkArrivalStatusWithLocalCarrier", label: "Check Arrival Status with Local Carrier" },
  { key: "secondUpdateToConsigneeWithObl", label: "2nd Update to Consignee along with OBL or telex BL" },
  { key: "checkCfsNomination", label: "Check CFS Nomination If required" },
  { key: "checkIgmToBeFiledVia", label: "Check IGM to be filed Via" },
  { key: "fileIgm", label: "File IGM" },
  { key: "checkHblMblTelexStatus", label: "Check HBL & MBL Telex Status with Agent" },
  { key: "checkArrivalStatus", label: "Check Arrival Status" },
  { key: "confirmAta", label: "Confirm ATA" },
  { key: "thirdUpdateToConsigneeWithIgm", label: "3rd Update to Consignee with IGM Details" },
  { key: "getCarrierInvoiceForLocalCharges", label: "Get Carrier Invoice for Local Charges" },
  { key: "generateInvoice", label: "Generate Invoice" },
  { key: "issueDoEndorsement", label: "Issue DO/Endorsement" },
  { key: "updateAgentForRelease", label: "Update Agent for Release of Shipment" },
  { key: "closeFile", label: "Close File" },
] as const;

export type KpiMilestoneKey = (typeof KPI_MILESTONES)[number]["key"];
