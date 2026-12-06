export const DATE_PRESETS = ["TODAY", "THIS_WEEK", "THIS_MONTH", "THIS_YEAR", "CUSTOM"] as const;
export type DatePreset = (typeof DATE_PRESETS)[number];

export const DATE_PRESET_LABELS: Record<DatePreset, string> = {
  TODAY: "Today",
  THIS_WEEK: "This Week",
  THIS_MONTH: "This Month",
  THIS_YEAR: "This Year",
  CUSTOM: "Custom",
};

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

/**
 * Mirrors the real app's list-screen default: date filters default to
 * "today only" rather than showing everything, so an empty result on first
 * load usually just means the range needs widening (01-fresa-analysis-notes.md §3).
 */
export function resolveDateRange(
  presetParam: string | undefined,
  fromParam: string | undefined,
  toParam: string | undefined
): { from: Date; to: Date; preset: DatePreset } {
  const preset = (DATE_PRESETS as readonly string[]).includes(presetParam ?? "")
    ? (presetParam as DatePreset)
    : "TODAY";

  const now = new Date();

  if (preset === "CUSTOM") {
    const from = fromParam ? startOfDay(new Date(fromParam)) : startOfDay(now);
    const to = toParam ? endOfDay(new Date(toParam)) : endOfDay(now);
    return { from, to, preset };
  }

  switch (preset) {
    case "THIS_WEEK": {
      const day = now.getDay();
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const monday = new Date(now);
      monday.setDate(now.getDate() + diffToMonday);
      return { from: startOfDay(monday), to: endOfDay(now), preset };
    }
    case "THIS_MONTH": {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      return { from: startOfDay(first), to: endOfDay(now), preset };
    }
    case "THIS_YEAR": {
      const first = new Date(now.getFullYear(), 0, 1);
      return { from: startOfDay(first), to: endOfDay(now), preset };
    }
    default:
      return { from: startOfDay(now), to: endOfDay(now), preset: "TODAY" };
  }
}
