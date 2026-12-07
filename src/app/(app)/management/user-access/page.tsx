import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { Prisma, Status } from "@/generated/prisma/client";

// 04 M3 "User Access" ("List of Users"): 11 confirmed columns, only
// column headers recorded (no sample row values), so Name vs Display
// Name vs Login map onto the closest existing User fields: Name =
// username (the login handle), Display Name = the existing displayName
// field, Login = username again (04 doesn't distinguish a separate
// login identifier from the username actually used to sign in).
export default async function UserAccessPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) return null;

  const sp = await searchParams;
  const status = param(sp, "status");

  const where: Prisma.UserWhereInput = {
    companyId: session.companyId,
    ...(status ? { status: status as Status } : {}),
  };

  const users = await prisma.user.findMany({
    where,
    include: { company: true },
    orderBy: { displayName: "asc" },
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "status", label: "Status", options: ["ACTIVE", "INVALID", "BLOCK"].map((s) => ({ value: s, label: s })) },
  ];

  return (
    <div>
      <h1 className="mb-4 text-lg font-semibold text-text">User Access</h1>

      <FilterPanel showDateRange={false} fields={fields} values={{ status }} />

      <SearchableTable
        columns={[
          { key: "name", label: "Name" },
          { key: "displayName", label: "Display Name" },
          { key: "status", label: "Status" },
          { key: "company", label: "Company" },
          { key: "type", label: "Type" },
          { key: "login", label: "Login" },
          { key: "email", label: "Email" },
          { key: "voucherRights", label: "Voucher Rights" },
          { key: "canChangeBaseCompany", label: "Change Base Company" },
          { key: "activity", label: "Activity" },
          { key: "remarks", label: "Remarks" },
        ]}
        rows={users.map((u): SearchableRow => ({
          key: u.id,
          search: [u.username, u.displayName, u.email, u.status].filter(Boolean).join(" "),
          cells: {
            name: u.username,
            displayName: u.displayName,
            status: <span className="text-text-dim">{u.status}</span>,
            company: <span className="text-text-dim">{u.company.name}</span>,
            type: <span className="text-text-dim">{u.type ?? "—"}</span>,
            login: <span className="text-text-dim">{u.username}</span>,
            email: <span className="text-text-dim">{u.email ?? "—"}</span>,
            voucherRights: <span className="text-text-dim">{u.voucherRights ?? "—"}</span>,
            canChangeBaseCompany: <span className="text-text-dim">{u.canChangeBaseCompany ? "Yes" : "No"}</span>,
            activity: <span className="text-text-dim">{u.lastActivityAt ? u.lastActivityAt.toLocaleString() : "—"}</span>,
            remarks: <span className="text-text-dim">{u.remarks ?? "—"}</span>,
          },
        }))}
        emptyMessage="No users match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
