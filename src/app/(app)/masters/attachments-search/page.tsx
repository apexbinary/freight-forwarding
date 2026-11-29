import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              <th className="px-3 py-2 font-medium">Entity</th>
              <th className="px-3 py-2 font-medium">Type</th>
              <th className="px-3 py-2 font-medium">File / Link</th>
              <th className="px-3 py-2 font-medium">Public</th>
              <th className="px-3 py-2 font-medium">Uploaded By</th>
              <th className="px-3 py-2 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-text-faint">
                  No attachments yet.
                </td>
              </tr>
            )}
            {rows.map((a) => (
              <tr key={a.id} className="border-t border-border-soft hover:bg-bg-1">
                <td className="px-3 py-2 text-text-dim">
                  {a.entityType} · {a.entityId.slice(0, 8)}
                </td>
                <td className="px-3 py-2 text-text">{a.type}</td>
                <td className="px-3 py-2 text-text-dim">
                  {a.fileUrl ? (
                    <a href={a.fileUrl} target="_blank" rel="noreferrer" className="text-accent hover:underline">
                      {a.fileName ?? "File"}
                    </a>
                  ) : a.externalLink ? (
                    <a
                      href={a.externalLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-accent hover:underline"
                    >
                      {a.externalLink}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-3 py-2 text-text-dim">{a.isPublic ? "Yes" : "No"}</td>
                <td className="px-3 py-2 text-text-dim">{a.uploadedBy.displayName}</td>
                <td className="px-3 py-2 text-text-dim">{a.createdAt.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
