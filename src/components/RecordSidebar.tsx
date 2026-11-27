import { getSidebarData, addComment, addAttachment, addFollowUp, sendNotification } from "@/lib/sidebar";

export async function RecordSidebar({
  entityType,
  entityId,
  pathname,
}: {
  entityType: string;
  entityId: string;
  pathname: string;
}) {
  const { comments, attachments, followUps, notifications, history } = await getSidebarData(entityType, entityId);

  const boundAddComment = addComment.bind(null, entityType, entityId, pathname);
  const boundAddAttachment = addAttachment.bind(null, entityType, entityId, pathname);
  const boundAddFollowUp = addFollowUp.bind(null, entityType, entityId, pathname);
  const boundSendNotification = sendNotification.bind(null, entityType, entityId, pathname);

  return (
    <aside className="w-full shrink-0 space-y-6 lg:w-72">
      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Comments</h3>
        <form action={boundAddComment} className="mb-2 flex gap-2">
          <input name="body" placeholder="Add a comment…" className="flex-1" />
          <button type="submit" className="rounded-md bg-accent px-2 text-sm text-white">
            +
          </button>
        </form>
        <ul className="space-y-2 text-sm">
          {comments.length === 0 && <li className="text-text-faint">No comments yet.</li>}
          {comments.map((c) => (
            <li key={c.id} className="rounded-md border border-border-soft bg-bg-1 p-2">
              <div className="text-text">{c.body}</div>
              <div className="mt-1 text-xs text-text-faint">
                {c.user.displayName} · {c.createdAt.toLocaleString()}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Attachments</h3>
        <form action={boundAddAttachment} className="mb-2 flex flex-col gap-2">
          <input name="fileName" placeholder="Label (optional)" />
          <input name="file" type="file" className="text-xs" />
          <div className="flex gap-2">
            <input name="externalLink" placeholder="…or a link instead" className="flex-1" />
            <button type="submit" className="rounded-md bg-accent px-2 text-sm text-white">
              +
            </button>
          </div>
        </form>
        <ul className="space-y-1 text-sm">
          {attachments.length === 0 && <li className="text-text-faint">No attachments yet.</li>}
          {attachments.map((a) => (
            <li key={a.id}>
              <a
                href={a.fileUrl ?? a.externalLink ?? "#"}
                target="_blank"
                rel="noreferrer"
                className="text-accent hover:underline"
              >
                {a.fileName ?? a.externalLink ?? a.fileUrl}
              </a>
              {a.type === "INTERNAL" && <span className="ml-1 text-text-faint">(file)</span>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Follow Ups</h3>
        <form action={boundAddFollowUp} className="mb-2 flex flex-col gap-2">
          <input name="dueDate" type="date" required />
          <div className="flex gap-2">
            <input name="remarks" placeholder="Remarks" className="flex-1" />
            <button type="submit" className="rounded-md bg-accent px-2 text-sm text-white">
              +
            </button>
          </div>
        </form>
        <ul className="space-y-1 text-sm">
          {followUps.length === 0 && <li className="text-text-faint">No follow ups yet.</li>}
          {followUps.map((f) => (
            <li key={f.id} className="text-text">
              {f.dueDate.toLocaleDateString()} — {f.remarks ?? "—"}{" "}
              <span className="text-text-faint">({f.status})</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">Notifications</h3>
        <p className="mb-2 text-xs text-text-faint">
          No WhatsApp/email provider configured — this records intent only, nothing is actually sent.
        </p>
        <form action={boundSendNotification} className="mb-2 flex flex-col gap-2">
          <select name="channel" defaultValue="WHATSAPP">
            <option value="WHATSAPP">WhatsApp</option>
            <option value="EMAIL">Email</option>
          </select>
          <input name="recipient" placeholder="Phone / email" />
          <div className="flex gap-2">
            <input name="message" placeholder="Message" className="flex-1" />
            <button type="submit" className="rounded-md bg-accent px-2 text-sm text-white">
              +
            </button>
          </div>
        </form>
        <ul className="space-y-1 text-sm">
          {notifications.length === 0 && <li className="text-text-faint">No notifications yet.</li>}
          {notifications.map((n) => (
            <li key={n.id} className="text-text">
              <span className="text-text-faint">[{n.channel} · stub]</span> {n.recipient}: {n.message}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase text-text-faint">History</h3>
        <ul className="space-y-1 text-xs text-text-dim">
          {history.length === 0 && <li className="text-text-faint">No history yet.</li>}
          {history.map((h) => (
            <li key={h.id}>
              {h.changedAt.toLocaleString()} · {h.action} · {h.changedBy?.displayName ?? "system"}
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
