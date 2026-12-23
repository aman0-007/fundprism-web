import type { Quartile } from "./peers";

export interface SpreadPoint {
  name: string;
  value: number;
  own?: boolean;
  quartile?: Quartile;
}
/** A column of the chart: how many values fall in one range. */
export interface Column {
  from: number;
  to: number;
  count: number;
  own: boolean;
  /** Split by quartile, best first; empty when the values are not ranked. */
  quartiles: { quartile: Quartile; count: number }[];
}

/** A round step near `raw`: 1, 2, 2.5 or 5 times a power of ten. */
function niceStep(raw: number): number {
  const power = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw * 0.999)!;
}

/** Groups values into equal, round ranges, about `target` of them. Zero is always an edge, so no range mixes gains and losses. */
export function spread(points: SpreadPoint[], target = 16, extra?: number): { from: number; to: number; columns: Column[] } {
  const all = [...points.map((p) => p.value), ...(extra === undefined ? [] : [extra])];
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  const step = hi > lo ? niceStep((hi - lo) / target) : Math.abs(hi) * 0.1 || 1;
  // Rounded so that 0.3 / 0.1 counts as 3, not 2.9999.
  const slot = (v: number) => Math.floor(Number((v / step).toFixed(9)));
  const first = slot(lo);
  const columns: Column[] = Array.from({ length: slot(hi) - first + 1 }, (_, i) => ({ from: (first + i) * step, to: (first + i + 1) * step, count: 0, own: false, quartiles: [] }));
  for (const p of points) {
    const c = columns[slot(p.value) - first];
    c.count++;
    if (p.own) c.own = true;
    if (p.quartile === undefined) continue;
    const part = c.quartiles.find((q) => q.quartile === p.quartile);
    if (part) part.count++;
    else c.quartiles.push({ quartile: p.quartile, count: 1 });
  }
  for (const c of columns) c.quartiles.sort((a, b) => a.quartile - b.quartile);
  return { from: columns[0].from, to: columns.at(-1)!.to, columns };
}
