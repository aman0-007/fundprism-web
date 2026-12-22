/**
 * Chart colours. Categorical set checked for colour-blind separation and
 * contrast on white. The CSS tokens in globals.css use the same values.
 */
export const COLORS = {
  ink: "#1c2538",
  muted: "#5b667a",
  grid: "#e6eaf2",
  surface: "#ffffff",
  fund: "#3b6ad0",
  benchmark: "#8290a8",
  median: "#e0a04a",
  green: "#2a9d7f",
  violet: "#8f6bd6",
  below: "#cb524e",
} as const;

/** Blue is ahead of peers, red is behind. The pair stays apart for colour-blind readers. Q labels always appear with them. */
export const QUARTILE = {
  1: { fill: "#3b6ad0", text: "#ffffff", label: "Q1", name: "Top quarter" },
  2: { fill: "#cddcf8", text: "#1c2538", label: "Q2", name: "Second quarter" },
  3: { fill: "#f9d9d2", text: "#1c2538", label: "Q3", name: "Third quarter" },
  4: { fill: "#cb524e", text: "#ffffff", label: "Q4", name: "Bottom quarter" },
} as const;

const mix = (a: string, b: string, t: number) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

/** Heatmap colour for a value from −1 to 1: red below zero, grey at zero, blue above. */
export function heatColor(x: number): { fill: string; text: string } {
  const t = Math.min(1, Math.abs(x)) ** 0.8;
  return { fill: mix("#f4f6fa", x < 0 ? QUARTILE[4].fill : QUARTILE[1].fill, t), text: t > 0.78 ? "#ffffff" : COLORS.ink };
}

/** Single-hue steps, light to dark, for ordered groups such as company size. */
export const STEPS = [
  { fill: "#3b6ad0", text: "#ffffff" },
  { fill: "#86a8ea", text: "#1c2538" },
  { fill: "#cddcf8", text: "#1c2538" },
  { fill: "#e6eaf2", text: "#1c2538" },
] as const;

/** One hue from light to dark, for values that only run upwards from zero. */
export function sequentialColor(x: number): { fill: string; text: string } {
  const t = Math.max(0, Math.min(1, x));
  return { fill: mix("#eff4fd", QUARTILE[1].fill, t), text: t > 0.8 ? "#ffffff" : COLORS.ink };
}

/** Each category has one colour wherever categories are compared. */
export const CATEGORY_COLOR = { "large-cap": COLORS.fund, "flexi-cap": COLORS.green, "small-cap": COLORS.median, "corporate-bond": COLORS.violet } as const;

/** Colours for up to four funds, given by slot so a fund keeps its colour when another leaves. */
export const SLOTS = [COLORS.fund, COLORS.median, COLORS.green, COLORS.violet] as const;
