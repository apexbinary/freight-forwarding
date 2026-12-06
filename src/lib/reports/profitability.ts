// Shared by the five Reports-MIS profitability-family reports (Client Wise,
// Client Department Wise, Salesman, Top-N, TradeLane Profitability) — all
// group a Booking set by some dimension and show the same P/A Sale/Cost/GP
// columns (04-reference-field-inventory.md M7). "P" (provisional) and "A"
// (actual) are rendered from the same computed number: the schema has a
// single saleRate/costRate per charge line, no separate provisional-vs-
// actual column, and 04 M7a's own note says the reference app showed
// identical P/A values in its sample rows too.

export type ChargeLike = { qty: unknown; saleRate: unknown; costRate: unknown };

export type ProfitabilityRow = {
  key: string;
  label: string;
  sale: number;
  cost: number;
  gp: number;
  gpPct: number | null;
};

export function computeProfitability<T>(
  items: T[],
  keyOf: (item: T) => string,
  labelOf: (item: T) => string,
  chargesOf: (item: T) => ChargeLike[]
): ProfitabilityRow[] {
  const groups = new Map<string, { label: string; sale: number; cost: number }>();

  for (const item of items) {
    const key = keyOf(item);
    const g = groups.get(key) ?? { label: labelOf(item), sale: 0, cost: 0 };
    for (const c of chargesOf(item)) {
      g.sale += Number(c.qty) * Number(c.saleRate);
      g.cost += Number(c.qty) * Number(c.costRate);
    }
    groups.set(key, g);
  }

  return Array.from(groups.entries()).map(([key, g]) => {
    const gp = g.sale - g.cost;
    return { key, label: g.label, sale: g.sale, cost: g.cost, gp, gpPct: g.sale ? (gp / g.sale) * 100 : null };
  });
}
