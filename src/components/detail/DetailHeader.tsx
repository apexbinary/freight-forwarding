import Link from "next/link";
import type { ReactNode } from "react";

export function DetailHeader({
  title,
  subtitle,
  backHref,
  editSlot,
  status,
  showBackLink = true,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  editSlot?: ReactNode;
  status?: string;
  showBackLink?: boolean;
}) {
  const statusColor =
    status === "ACTIVE" ? "text-success" : status === "BLOCK" ? "text-danger" : "text-warning";

  return (
    <div className="mb-4 flex items-start justify-between">
      <div>
        {showBackLink && (
          <Link href={backHref} className="text-sm text-text-dim hover:text-text">
            ← Back
          </Link>
        )}
        <h1 className="mt-1 text-lg font-semibold text-text">{title}</h1>
        {subtitle && <p className="text-sm text-text-dim">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        {status && <span className={`text-sm font-medium ${statusColor}`}>{status}</span>}
        {editSlot}
      </div>
    </div>
  );
}
