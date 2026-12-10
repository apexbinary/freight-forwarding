import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { EmployeeRecordModal } from "@/components/hr/EmployeeRecordModal";
import { createBookmark, deleteBookmark } from "./actions";

// Fresa's "Favorites" ("Bookmark Manager") — personal saved-page bookmarks,
// not business master data, kept for 1:1 Masters-tile parity. Scoped per
// user, not per company.
export default async function FavoritesPage() {
  const session = await getSession();
  if (!session) notFound();

  const bookmarks = await prisma.bookmark.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">Favorites</h1>
        <EmployeeRecordModal title="Add Bookmark" action={createBookmark}>
          <div className="grid grid-cols-2 gap-3">
            <input name="name" placeholder="Name" required className="col-span-2" />
            <input name="url" type="url" placeholder="URL" required className="col-span-2" />
            <input name="tags" placeholder="Tags" className="col-span-2" />
            <input name="remarks" placeholder="Remarks" className="col-span-2" />
          </div>
        </EmployeeRecordModal>
      </div>
      <p className="mb-4 text-sm text-text-dim">Favorites maintains the user&apos;s bookmarks.</p>

      <ul className="space-y-2 text-sm">
        {bookmarks.length === 0 && <li className="text-text-faint">No bookmarks yet.</li>}
        {bookmarks.map((b) => (
          <li key={b.id} className="flex items-center justify-between rounded-md border border-border-soft bg-bg-1 p-2 text-text">
            <div>
              <a href={b.url} target="_blank" rel="noreferrer" className="font-medium text-accent hover:underline">
                {b.name}
              </a>
              <div className="text-xs text-text-faint">
                {b.url}
                {b.tags && ` · ${b.tags}`}
              </div>
            </div>
            <form action={deleteBookmark.bind(null, b.id)}>
              <button type="submit" className="text-sm text-danger hover:underline">
                Delete
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
