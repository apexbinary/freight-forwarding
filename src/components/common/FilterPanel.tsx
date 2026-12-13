import { DATE_PRESETS, DATE_PRESET_LABELS, type DatePreset } from "@/lib/filters/dateRange";

export type FilterFieldDef =
  | { type: "select"; name: string; label: string; options: { value: string; label: string }[] }
  | { type: "text"; name: string; label: string; placeholder?: string }
  | { type: "date"; name: string; label: string };

type Props = {
  fields: FilterFieldDef[];
  values: Record<string, string | undefined>;
  dateLabel?: string;
  showDateRange?: boolean;
};

/**
 * Server-rendered GET filter form mirroring the real app's list-screen
 * pattern (Date Range type+preset, From/To, dimension selects) → Submit
 * re-queries the server via the URL's search params; no client JS needed.
 * From/To only take effect when Date Range = Custom.
 */
export function FilterPanel({ fields, values, dateLabel = "Date Range", showDateRange = true }: Props) {
  const currentPreset = (values.datePreset as DatePreset) ?? "TODAY";

  return (
    <form method="GET" className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-border bg-bg-1 p-3">
      {showDateRange && (
        <>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">{dateLabel}</label>
            <select name="datePreset" defaultValue={currentPreset}>
              {DATE_PRESETS.map((p) => (
                <option key={p} value={p}>
                  {DATE_PRESET_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">From (if Custom)</label>
            <input type="date" name="from" defaultValue={values.from ?? ""} />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-dim">To (if Custom)</label>
            <input type="date" name="to" defaultValue={values.to ?? ""} />
          </div>
        </>
      )}

      {fields.map((f) => (
        <div key={f.name} className="flex flex-col gap-1">
          <label className="text-xs text-text-dim">{f.label}</label>
          {f.type === "select" ? (
            <select name={f.name} defaultValue={values[f.name] ?? ""}>
              <option value="">All</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : f.type === "date" ? (
            <input type="date" name={f.name} defaultValue={values[f.name] ?? ""} className="w-40" />
          ) : (
            <input
              type="text"
              name={f.name}
              defaultValue={values[f.name] ?? ""}
              placeholder={f.placeholder}
              className="w-40"
            />
          )}
        </div>
      ))}

      <div className="flex gap-2">
        <button type="submit" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent/90">
          Submit
        </button>
        <a href="?" className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text">
          Reset
        </a>
      </div>
    </form>
  );
}
