import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

// Read-only (05 S-4: no Create button on this list in the reference app).
// Columns confirmed in 04 "Sales" > Client Request List.
export default async function ClientRequestListPage() {
  const session = await getSession();
  if (!session) return null;

  const requests = await prisma.clientRequest.findMany({
    where: { companyId: session.companyId },
    include: { createdBy: true },
    orderBy: { createdAt: "desc" },
  });

  const rows: SearchableRow[] = requests.map((r) => ({
    key: r.id,
    search: [r.code, r.name, r.status, r.type, r.category, r.port, r.vendorCode].filter(Boolean).join(" "),
    cells: {
      createdBy: r.createdBy?.displayName ?? "—",
      code: r.code,
      name: r.name,
      status: r.status,
      type: r.type ?? "—",
      category: r.category ?? "—",
      port: r.port ?? "—",
      website: r.website ?? "—",
      vendorCode: r.vendorCode ?? "—",
      remarks: r.remarks ?? "—",
    },
  }));

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">Client Request List</h1>
      <SearchableTable
        columns={[
          { key: "createdBy", label: "Created By" },
          { key: "code", label: "Code" },
          { key: "name", label: "Name" },
          { key: "status", label: "Status" },
          { key: "type", label: "Type" },
          { key: "category", label: "Category" },
          { key: "port", label: "Port" },
          { key: "website", label: "Website" },
          { key: "vendorCode", label: "Vendor Code" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={rows}
        emptyMessage="No client requests yet."
        searchPlaceholder="Search client requests…"
      />
    </div>
  );
}
