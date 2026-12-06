import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SearchableTable, type SearchableRow } from "@/components/common/SearchableTable";

export default async function AttachmentsSearchPage() {
  const session = await getSession();
  if (!session) notFound();

  const rows = await prisma.attachment.findMany({
    where: { companyId: session.companyId },
    include: { uploadedBy: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="mb-1 text-lg font-semibold text-text">Attachments Search</h1>
      <p className="mb-4 text-sm text-text-dim">
        To maintain all the job &amp; shipment related documents across the company.
      </p>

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
        emptyMessage="No attachments yet."
        searchPlaceholder="Search by entity, type, file name, uploaded by…"
      />
    </div>
  );
}
