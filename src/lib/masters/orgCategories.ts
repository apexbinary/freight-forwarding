import type { OrgCategory } from "@/generated/prisma/client";

// Live-verified against fresacloud.com's Organization Edit > Category List
// two-list selector (2026-12-07), cross-confirmed by
// 04-reference-field-inventory.md's Sales > Salespersonwise Voucher Report
// "Category" filter (same 28 values).
export const ORG_CATEGORIES: OrgCategory[] = [
  "AGENT",
  "AIRLINE",
  "BANK",
  "BROKER",
  "BUYER",
  "CARRIER",
  "CARRIER_AGENT",
  "CFS",
  "CLEARING_AGENT",
  "CLIENT",
  "CO_LOADER",
  "CONSIGNEE",
  "CONSOLIDATOR",
  "DELIVER_TO",
  "DELIVERY_AGENT",
  "EMPLOYEE",
  "FORWARDER",
  "INTERBRANCH",
  "NOTIFY1",
  "NOTIFY2",
  "ORIGIN_AGENT",
  "OTHERS",
  "PRINCIPAL",
  "SHIPPER",
  "SUPPLIER",
  "TRANSPORTER",
  "WAREHOUSE",
  "WMS_CUSTOMER",
];

// Confirmed Primary Type dropdown (narrower subset of the categories above).
export const ORG_PRIMARY_TYPES = [
  "AGENT",
  "BANK",
  "CARRIER",
  "CARRIER AGENT",
  "CLIENT",
  "CONSIGNEE",
  "FORWARDER",
  "ORIGIN AGENT",
  "OTHERS",
  "SUPPLIER",
];

// Confirmed dropdown options for Tax Recipent Type / Taxpayer Type.
export const ORG_TAX_RECIPIENT_TYPES = ["Taxpayer", "Normal consumer", "Government", "Foreign"];
export const ORG_TAXPAYER_TYPES = ["Person", "Business"];
