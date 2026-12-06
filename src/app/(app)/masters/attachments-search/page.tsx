import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";
import { FilterPanel, type FilterFieldDef } from "@/components/common/FilterPanel";
import { param, type RawSearchParams } from "@/lib/filters/searchParams";
import type { AttachmentType, Prisma } from "@/generated/prisma/client";

export default async function AttachmentsSearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const session = await getSession();
  if (!session) notFound();

  const sp = await searchParams;
  const type = param(sp, "type");
  const isPublic = param(sp, "isPublic");
  const uploadedById = param(sp, "uploadedById");
  const entityType = param(sp, "entityType");

  const users = await prisma.user.findMany({ where: { companyId: session.companyId }, orderBy: { displayName: "asc" } });

  const where: Prisma.AttachmentWhereInput = {
    companyId: session.companyId,
    ...(type ? { type: type as AttachmentType } : {}),
    ...(isPublic ? { isPublic: isPublic === "true" } : {}),
    ...(uploadedById ? { uploadedById } : {}),
    ...(entityType ? { entityType: { contains: entityType, mode: "insensitive" } } : {}),
  };

  const rows = await prisma.attachment.findMany({
    where,
    include: { uploadedBy: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const fields: FilterFieldDef[] = [
    { type: "select", name: "type", label: "Type", options: ["INTERNAL", "EXTERNAL"].map((t) => ({ value: t, label: t })) },
    {
      type: "select",
      name: "isPublic",
      label: "Public",
      options: [
        { value: "true", label: "Yes" },
        { value: "false", label: "No" },
      ],
    },
    { type: "select", name: "uploadedById", label: "Uploaded By", options: users.map((u) => ({ value: u.id, label: u.displayName })) },
    { type: "text", name: "entityType", label: "Entity Type" },
  ];

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Attachments Search</h1>
      <p className="mb-4 text-sm text-text-dim">
        To maintain all the job &amp; shipment related documents across the company. No date range here — this is
        a lookup tool over the whole archive, not a daily activity log.
      </p>

      <FilterPanel showDateRange={false} fields={fields} values={{ type, isPublic, uploadedById, entityType }} />

      <SearchableTable
        columns={[
          { key: "entity", label: "Entity" },
          { key: "type", label: "Type" },
          { key: "file", label: "File / Link" },
          { key: "public", label: "Public" },
          { key: "uploadedBy", label: "Uploaded By" },
          { key: "date", label: "Date" },
        ]}
        rows={rows.map((a): SearchableRow => {
          const entity = `${a.entityType} · ${a.entityId.slice(0, 8)}`;
          return {
            key: a.id,
            search: [entity, a.type, a.fileName, a.externalLink, a.uploadedBy.displayName].filter(Boolean).join(" "),
            cells: {
              entity: <span className="text-text-dim">{entity}</span>,
              type: a.type,
              file: a.fileUrl ? (
                <a href={a.fileUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                  {a.fileName ?? "File"}
                </a>
              ) : a.externalLink ? (
                <a href={a.externalLink} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                  {a.externalLink}
                </a>
              ) : (
                "—"
              ),
              public: <span className="text-text-dim">{a.isPublic ? "Yes" : "No"}</span>,
              uploadedBy: <span className="text-text-dim">{a.uploadedBy.displayName}</span>,
              date: <span className="text-text-dim">{a.createdAt.toLocaleString()}</span>,
            },
          };
        })}
        emptyMessage="No attachments match this filter."
        searchPlaceholder="Refine within these results…"
      />
    </div>
  );
}
