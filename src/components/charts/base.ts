import { COLORS } from "@/config/theme";

const FONT = '"Figtree Variable", system-ui, sans-serif';

/** Shared look for axes, grid and tooltip. */
export const textStyle = { fontFamily: FONT, color: COLORS.muted, fontSize: 12 };
export const grid = { left: 8, right: 16, top: 16, bottom: 8, outerBoundsMode: "same" as const, outerBoundsContain: "axisLabel" as const };
export const valueAxis = {
  type: "value" as const,
  axisLine: { show: false },
  axisTick: { show: false },
  splitLine: { lineStyle: { color: COLORS.grid, type: [3, 4] as [number, number] } },
  axisLabel: textStyle,
};
export const lineAxis = {
  axisLine: { lineStyle: { color: "#cbd3e1" } },
  axisTick: { show: false },
  splitLine: { show: false },
  axisLabel: { ...textStyle, hideOverlap: true },
};
export const tooltip = {
  backgroundColor: COLORS.surface,
  borderColor: COLORS.grid,
  padding: [10, 12],
  textStyle: { fontFamily: FONT, color: COLORS.ink, fontSize: 13 },
  confine: true,
  extraCssText: "border-radius:10px;box-shadow:0 8px 28px -10px rgb(28 37 56 / 0.28);",
};

/** About this many points per line. More only makes a long line look jagged. */
const POINTS = 130;

/**
 * Dates worth drawing: evenly spaced, counted back from the last one, plus the
 * highest and lowest point of every line so no peak or fall is lost.
 */
export function drawnDates(lines: { dates: string[]; values: number[] }[]): Set<string> | null {
  const longest = lines.reduce((a, b) => (b.dates.length > a.dates.length ? b : a));
  const last = longest.dates.length - 1;
  const every = Math.ceil(longest.dates.length / POINTS);
  if (every < 2) return null;
  const keep = new Set(longest.dates.filter((_, i) => (last - i) % every === 0 || i === 0));
  for (const { dates, values } of lines) {
    let low = 0;
    let high = 0;
    values.forEach((v, i) => {
      if (v < values[low]) low = i;
      if (v > values[high]) high = i;
    });
    for (const i of [0, low, high, dates.length - 1]) keep.add(dates[i]);
  }
  return keep;
}

/** One tooltip line: a colour key, a name and a value. */
export function tipRow(color: string | null, name: string, value: string): string {
  const key = color ? `<span style="width:8px;height:8px;border-radius:50%;background:${color};display:inline-block"></span>` : "";
  return `<div style="display:flex;align-items:center;gap:8px;margin-top:4px">${key}<span style="flex:1">${name}</span><b style="margin-left:14px">${value}</b></div>`;
}
