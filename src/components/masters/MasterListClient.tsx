"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import type { ColumnDef, FieldDef } from "@/lib/masters/registry";
import type { MasterRow } from "@/lib/masters/data";
import type { MutateResult } from "@/lib/masters/mutate";

type Props = {
  label: string;
  pluralLabel: string;
  columns: ColumnDef[];
  rows: MasterRow[];
  fields: FieldDef[];
  recordValues: Record<string, Record<string, unknown>>;
  createAction: (formData: FormData) => Promise<MutateResult>;
  updateAction: (id: string, formData: FormData) => Promise<MutateResult>;
  deleteAction: (id: string) => Promise<MutateResult>;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  filterPanel?: ReactNode;
};

export function MasterListClient({
  label,
  pluralLabel,
  columns,
  rows,
  fields,
  recordValues,
  createAction,
  updateAction,
  deleteAction,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  filterPanel,
}: Props) {
  const [editingId, setEditingId] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");

  const isOpen = editingId !== undefined;
  const currentValues = editingId ? recordValues[editingId] ?? {} : {};

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      columns.some((c) => String(row[c.key] ?? "").toLowerCase().includes(q))
    );
  }, [rows, columns, query]);

  function closeModal() {
    setEditingId(undefined);
    setError(null);
  }

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = editingId
        ? await updateAction(editingId, formData)
        : await createAction(formData);
      if (result.ok) {
        closeModal();
      } else {
        setError(result.error);
      }
    });
  }

  function handleDelete(id: string) {
    if (!confirm(`Delete this ${label.toLowerCase()} record?`)) return;
    startTransition(async () => {
      await deleteAction(id);
    });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-lg font-semibold text-text">{pluralLabel}</h1>
        {canCreate && (
          <button
            onClick={() => setEditingId(null)}
            className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90"
          >
            Create
          </button>
        )}
      </div>

      {filterPanel}

      {rows.length > 0 && (
        <div className="mb-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${pluralLabel.toLowerCase()}…`}
            className="w-full max-w-sm"
            aria-label="Search"
          />
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-1 text-text-dim">
            <tr>
              {columns.map((c) => (
                <th key={c.key} className="px-3 py-2 font-medium">
                  {c.label}
                </th>
              ))}
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-6 text-center text-text-faint">
                  No records yet.
                </td>
              </tr>
            )}
            {rows.length > 0 && filteredRows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-6 text-center text-text-faint">
                  No records match your search.
                </td>
              </tr>
            )}
            {filteredRows.map((row) => (
              <tr key={row.id} className="border-t border-border-soft hover:bg-bg-1">
                {columns.map((c) => (
                  <td key={c.key} className="px-3 py-2 text-text">
                    {row[c.key] ?? "—"}
                  </td>
                ))}
                <td className="px-3 py-2 text-right">
                  {canEdit && (
                    <button
                      onClick={() => setEditingId(row.id)}
                      className="mr-3 text-accent hover:underline"
                    >
                      Edit
                    </button>
                  )}
                  {canDelete && (
                    <button
                      onClick={() => handleDelete(row.id)}
                      className="text-danger hover:underline"
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-md flex-col rounded-lg border border-border bg-bg-1">
            <h2 className="px-6 pt-6 text-base font-semibold text-text">
              {editingId ? `Edit ${label}` : `Create ${label}`}
            </h2>
            <form
              action={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <div className="flex flex-col gap-3">
                  {fields.map((field) => (
                    <div key={field.name} className="flex flex-col gap-1">
                      <label className="text-xs text-text-dim">
                        {field.label}
                        {field.required && " *"}
                      </label>
                      {field.type === "select" ? (
                        <select
                          name={field.name}
                          required={field.required}
                          defaultValue={(currentValues[field.name] as string) ?? ""}
                        >
                          <option value="" disabled>
                            Select…
                          </option>
                          {field.options?.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : field.type === "checkbox" ? (
                        <input
                          type="checkbox"
                          name={field.name}
                          defaultChecked={Boolean(currentValues[field.name])}
                          className="h-4 w-4"
                        />
                      ) : (
                        <input
                          type={field.type === "date" ? "date" : field.type === "number" || field.type === "decimal" ? "number" : "text"}
                          step={field.type === "decimal" ? "0.01" : undefined}
                          name={field.name}
                          required={field.required}
                          defaultValue={(currentValues[field.name] as string) ?? ""}
                        />
                      )}
                    </div>
                  ))}

                  {error && <p className="text-sm text-danger">{error}</p>}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-border-soft px-6 py-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-60"
                >
                  {pending ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
