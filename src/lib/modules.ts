// The module set observed in the left nav of the source app (§2/§4).
export const MODULES = [
  { code: "CUSTOMER_SERVICE", name: "Customer Service", icon: "headset", sortOrder: 1 },
  { code: "OPERATIONS", name: "Operations", icon: "container", sortOrder: 2 },
  { code: "DOCUMENTATION", name: "Documentation", icon: "file-text", sortOrder: 3 },
  { code: "HR", name: "HR", icon: "users", sortOrder: 4 },
  { code: "MANAGEMENT", name: "Management", icon: "bar-chart", sortOrder: 5 },
  { code: "MASTERS", name: "Masters", icon: "database", sortOrder: 6 },
  { code: "QUOTATION", name: "Quotations", icon: "file-signature", sortOrder: 7 },
  { code: "SALES", name: "Sales", icon: "trending-up", sortOrder: 8 },
  { code: "ACCOUNTS", name: "Accounts", icon: "wallet", sortOrder: 9 },
  { code: "SETTINGS", name: "Settings", icon: "settings", sortOrder: 10 },
  { code: "ADMINISTRATOR", name: "Administrator", icon: "shield", sortOrder: 11 },
] as const;

export type ModuleCode = (typeof MODULES)[number]["code"];
