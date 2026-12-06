// Sales Lead's "Date Range" filter is a two-dropdown composite specific to
// this one screen (date type x period), not the shared Today/This-Week/etc.
// preset used by lib/filters/dateRange.ts elsewhere in the app. Kept in its
// own file so other modules' date filtering is untouched.
// Source: 04-reference-field-inventory.md, "Sales" > Lead.

export const LEAD_DATE_TYPES = ["CREATED", "FOLLOWUP", "UPDATED"] as const;
export type LeadDateType = (typeof LEAD_DATE_TYPES)[number];

export const LEAD_DATE_TYPE_LABELS: Record<LeadDateType, string> = {
  CREATED: "Created",
  FOLLOWUP: "Followup",
  UPDATED: "Updated",
};

export const DEFAULT_LEAD_DATE_TYPE: LeadDateType = "FOLLOWUP";

export const LEAD_PERIODS = [
  "TODAY",
  "THIS_WEEK",
  "THIS_MONTH",
  "YESTERDAY",
  "LAST_WEEK",
  "LAST_7_DAYS",
  "LAST_14_DAYS",
  "LAST_MONTH",
  "LAST_CALENDAR_MONTH",
  "LAST_2_MONTHS",
  "LAST_3_MONTHS",
  "LAST_6_MONTHS",
  "LAST_1_YEAR",
  "LAST_2_YEARS",
  "LAST_YEAR",
  "TOMORROW",
  "NEXT_WEEK",
  "NEXT_7_DAYS",
  "NEXT_14_DAYS",
  "NEXT_MONTH",
  "NEXT_CALENDAR_MONTH",
  "NEXT_2_MONTHS",
  "NEXT_3_MONTHS",
  "NEXT_6_MONTHS",
  "NEXT_1_YEAR",
  "CUSTOM_RANGE",
  "ALL_RECORDS",
  "CURRENT_YEAR",
] as const;
export type LeadPeriod = (typeof LEAD_PERIODS)[number];

export const DEFAULT_LEAD_PERIOD: LeadPeriod = "TODAY";

export const LEAD_PERIOD_LABELS: Record<LeadPeriod, string> = {
  TODAY: "Today",
  THIS_WEEK: "This Week",
  THIS_MONTH: "This Month",
  YESTERDAY: "Yesterday",
  LAST_WEEK: "Last Week",
  LAST_7_DAYS: "Last 7 Days",
  LAST_14_DAYS: "Last 14 Days",
  LAST_MONTH: "Last Month",
  LAST_CALENDAR_MONTH: "Last Calendar Month",
  LAST_2_MONTHS: "Last 2 Months",
  LAST_3_MONTHS: "Last 3 Months",
  LAST_6_MONTHS: "Last 6 Months",
  LAST_1_YEAR: "Last 1 Year",
  LAST_2_YEARS: "Last 2 Years",
  LAST_YEAR: "Last Year",
  TOMORROW: "Tomorrow",
  NEXT_WEEK: "Next Week",
  NEXT_7_DAYS: "Next 7 Days",
  NEXT_14_DAYS: "Next 14 Days",
  NEXT_MONTH: "Next Month",
  NEXT_CALENDAR_MONTH: "Next Calendar Month",
  NEXT_2_MONTHS: "Next 2 Months",
  NEXT_3_MONTHS: "Next 3 Months",
  NEXT_6_MONTHS: "Next 6 Months",
  NEXT_1_YEAR: "Next 1 Year",
  CUSTOM_RANGE: "Custom Range",
  ALL_RECORDS: "All Records",
  CURRENT_YEAR: "CURRENT YEAR",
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
function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function addMonths(d: Date, n: number) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}
function addYears(d: Date, n: number) {
  const x = new Date(d);
  x.setFullYear(x.getFullYear() + n);
  return x;
}
// Monday-start week, matching lib/filters/dateRange.ts's THIS_WEEK convention.
function startOfWeek(d: Date) {
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  return startOfDay(addDays(d, diffToMonday));
}
function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d: Date) {
  return endOfDay(new Date(d.getFullYear(), d.getMonth() + 1, 0));
}

export function resolveLeadPeriod(
  periodParam: string | undefined,
  fromParam: string | undefined,
  toParam: string | undefined,
  now: Date = new Date()
): { from: Date | null; to: Date | null; period: LeadPeriod } {
  const period = (LEAD_PERIODS as readonly string[]).includes(periodParam ?? "")
    ? (periodParam as LeadPeriod)
    : DEFAULT_LEAD_PERIOD;

  switch (period) {
    case "ALL_RECORDS":
      return { from: null, to: null, period };
    case "CUSTOM_RANGE": {
      const from = fromParam ? startOfDay(new Date(fromParam)) : startOfDay(now);
      const to = toParam ? endOfDay(new Date(toParam)) : endOfDay(now);
      return { from, to, period };
    }
    case "TODAY":
      return { from: startOfDay(now), to: endOfDay(now), period };
    case "YESTERDAY": {
      const y = addDays(now, -1);
      return { from: startOfDay(y), to: endOfDay(y), period };
    }
    case "TOMORROW": {
      const t = addDays(now, 1);
      return { from: startOfDay(t), to: endOfDay(t), period };
    }
    case "THIS_WEEK":
      return { from: startOfWeek(now), to: endOfDay(now), period };
    case "LAST_WEEK": {
      const thisWeekStart = startOfWeek(now);
      return { from: addDays(thisWeekStart, -7), to: endOfDay(addDays(thisWeekStart, -1)), period };
    }
    case "NEXT_WEEK": {
      const nextWeekStart = addDays(startOfWeek(now), 7);
      return { from: nextWeekStart, to: endOfDay(addDays(nextWeekStart, 6)), period };
    }
    case "LAST_7_DAYS":
      return { from: startOfDay(addDays(now, -7)), to: endOfDay(now), period };
    case "LAST_14_DAYS":
      return { from: startOfDay(addDays(now, -14)), to: endOfDay(now), period };
    case "NEXT_7_DAYS":
      return { from: startOfDay(now), to: endOfDay(addDays(now, 7)), period };
    case "NEXT_14_DAYS":
      return { from: startOfDay(now), to: endOfDay(addDays(now, 14)), period };
    case "THIS_MONTH":
      return { from: startOfDay(startOfMonth(now)), to: endOfDay(now), period };
    case "LAST_MONTH":
      return { from: startOfDay(addMonths(now, -1)), to: endOfDay(now), period };
    case "NEXT_MONTH":
      return { from: startOfDay(now), to: endOfDay(addMonths(now, 1)), period };
    case "LAST_CALENDAR_MONTH": {
      const lastMonthStart = addMonths(startOfMonth(now), -1);
      return { from: startOfDay(lastMonthStart), to: endOfMonth(lastMonthStart), period };
    }
    case "NEXT_CALENDAR_MONTH": {
      const nextMonthStart = addMonths(startOfMonth(now), 1);
      return { from: startOfDay(nextMonthStart), to: endOfMonth(nextMonthStart), period };
    }
    case "LAST_2_MONTHS":
      return { from: startOfDay(addMonths(now, -2)), to: endOfDay(now), period };
    case "LAST_3_MONTHS":
      return { from: startOfDay(addMonths(now, -3)), to: endOfDay(now), period };
    case "LAST_6_MONTHS":
      return { from: startOfDay(addMonths(now, -6)), to: endOfDay(now), period };
    case "NEXT_2_MONTHS":
      return { from: startOfDay(now), to: endOfDay(addMonths(now, 2)), period };
    case "NEXT_3_MONTHS":
      return { from: startOfDay(now), to: endOfDay(addMonths(now, 3)), period };
    case "NEXT_6_MONTHS":
      return { from: startOfDay(now), to: endOfDay(addMonths(now, 6)), period };
    case "LAST_1_YEAR":
      return { from: startOfDay(addYears(now, -1)), to: endOfDay(now), period };
    case "LAST_2_YEARS":
      return { from: startOfDay(addYears(now, -2)), to: endOfDay(now), period };
    case "NEXT_1_YEAR":
      return { from: startOfDay(now), to: endOfDay(addYears(now, 1)), period };
    case "LAST_YEAR": {
      const y = now.getFullYear() - 1;
      return { from: new Date(y, 0, 1), to: endOfDay(new Date(y, 11, 31)), period };
    }
    case "CURRENT_YEAR":
      return { from: new Date(now.getFullYear(), 0, 1), to: endOfDay(now), period };
    default:
      return { from: startOfDay(now), to: endOfDay(now), period: "TODAY" };
  }
}
