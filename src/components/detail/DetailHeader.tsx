import Link from "next/link";

export function DetailHeader({
  title,
  subtitle,
  backHref,
  editHref,
  status,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  editHref?: string;
  status?: string;
}) {
  const statusColor =
    status === "ACTIVE" ? "text-success" : status === "BLOCK" ? "text-danger" : "text-warning";

  return (
    <div className="mb-4 flex items-start justify-between">
      <div>
        <Link href={backHref} className="text-sm text-text-dim hover:text-text">
          ← Back
        </Link>
        <h1 className="mt-1 text-lg font-semibold text-text">{title}</h1>
        {subtitle && <p className="text-sm text-text-dim">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {status && <span className={`text-sm font-medium ${statusColor}`}>{status}</span>}
        {editHref && (
          <Link
            href={editHref}
            className="rounded-md border border-border px-3 py-1.5 text-sm text-text hover:bg-bg-2"
          >
            Edit
          </Link>
        )}
      </div>
    </div>
  );
}
