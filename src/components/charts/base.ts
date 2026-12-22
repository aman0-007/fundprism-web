import { COLORS } from "@/config/theme";

const FONT = '"Archivo Variable", system-ui, sans-serif';

/** Shared look for axes, grid and tooltip. */
export const textStyle = { fontFamily: FONT, color: COLORS.muted, fontSize: 12 };
export const grid = { left: 8, right: 16, top: 16, bottom: 8, outerBoundsMode: "same" as const, outerBoundsContain: "axisLabel" as const };
export const valueAxis = {
  type: "value" as const,
  axisLine: { show: false },
  axisTick: { show: false },
  splitLine: { lineStyle: { color: COLORS.grid } },
  axisLabel: textStyle,
};
export const lineAxis = {
  axisLine: { lineStyle: { color: COLORS.muted } },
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
};

/** One tooltip line: a colour key, a name and a value. */
export function tipRow(color: string | null, name: string, value: string): string {
  const key = color ? `<span style="width:12px;height:3px;background:${color};display:inline-block"></span>` : "";
  return `<div style="display:flex;align-items:center;gap:8px;margin-top:4px">${key}<span style="flex:1">${name}</span><b style="margin-left:14px">${value}</b></div>`;
}
