/**
 * Chart colours. Categorical set checked for colour-blind separation and
 * contrast on white. The CSS tokens in globals.css use the same values.
 */
export const COLORS = {
  ink: "#14213d",
  muted: "#55627a",
  grid: "#e3e8ef",
  surface: "#ffffff",
  fund: "#1f57c3",
  benchmark: "#55627a",
  median: "#c9650a",
  green: "#0f8a6d",
  violet: "#8a4fc0",
  below: "#c9302c",
} as const;

/** Blue is ahead of peers, orange is behind. Q labels always appear with them. */
export const QUARTILE = {
  1: { fill: "#1b4f9c", text: "#ffffff", label: "Q1", name: "Top quarter" },
  2: { fill: "#b9d3f3", text: "#14213d", label: "Q2", name: "Second quarter" },
  3: { fill: "#f8d2a6", text: "#14213d", label: "Q3", name: "Third quarter" },
  4: { fill: "#a8480c", text: "#ffffff", label: "Q4", name: "Bottom quarter" },
} as const;

const mix = (a: string, b: string, t: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

/** Heatmap colour for a value from −1 to 1: orange below zero, grey at zero, blue above. */
export function heatColor(x: number): { fill: string; text: string } {
  const t = Math.min(1, Math.abs(x)) ** 0.8;
  return { fill: mix("#f1f3f6", x < 0 ? QUARTILE[4].fill : QUARTILE[1].fill, t), text: t > 0.68 ? "#ffffff" : COLORS.ink };
}

/** Single-hue steps, light to dark, for ordered groups such as company size. */
export const STEPS = [
  { fill: "#1b4f9c", text: "#ffffff" },
  { fill: "#5b8fd6", text: "#14213d" },
  { fill: "#b9d3f3", text: "#14213d" },
  { fill: "#e3e8ef", text: "#14213d" },
] as const;

/** One hue from light to dark, for values that only run upwards from zero. */
export function sequentialColor(x: number): { fill: string; text: string } {
  const t = Math.max(0, Math.min(1, x));
  return { fill: mix("#eef3fa", QUARTILE[1].fill, t), text: t > 0.72 ? "#ffffff" : COLORS.ink };
}

/** Each category has one colour wherever categories are compared. */
export const CATEGORY_COLOR = { "large-cap": COLORS.fund, "flexi-cap": COLORS.green, "small-cap": COLORS.median, "corporate-bond": COLORS.violet } as const;

/** Colours for up to four funds, given by slot so a fund keeps its colour when another leaves. */
export const SLOTS = [COLORS.fund, COLORS.median, COLORS.green, COLORS.violet] as const;
