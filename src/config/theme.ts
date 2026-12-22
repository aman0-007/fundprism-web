/**
 * Chart colours, as names of the CSS variables in app/globals.css. The browser
 * fills them in, so charts follow the light and dark theme without redrawing.
 * Both sets were checked for colour-blind separation on their own background.
 */
export const COLORS = {
  ink: "var(--ink)",
  muted: "var(--muted)",
  surface: "var(--paper)",
  mist: "var(--mist)",
  grid: "var(--c-grid)",
  axis: "var(--c-axis)",
  /** Zero lines and the line that follows the pointer. */
  guide: "var(--c-guide)",
  /** Peers behind the chosen fund. */
  quiet: "var(--c-quiet)",
  hover: "var(--c-hover)",
  /** Behind a label that crosses a line. */
  label: "var(--c-label)",
  fund: "var(--c-fund)",
  benchmark: "var(--c-benchmark)",
  median: "var(--c-median)",
  green: "var(--c-green)",
  violet: "var(--c-violet)",
  below: "var(--c-below)",
} as const;

/** Blue is ahead of peers, red is behind. The pair stays apart for colour-blind readers. Q labels always appear with them. */
export const QUARTILE = {
  1: { fill: "var(--q1)", text: "#ffffff", label: "Q1", name: "Top quarter" },
  2: { fill: "var(--q2)", text: COLORS.ink, label: "Q2", name: "Second quarter" },
  3: { fill: "var(--q3)", text: COLORS.ink, label: "Q3", name: "Third quarter" },
  4: { fill: "var(--q4)", text: "#ffffff", label: "Q4", name: "Bottom quarter" },
} as const;

/** `t` from 0 to 1 is how much of the colour to mix into the neutral background. */
const tint = (color: string, t: number) => `color-mix(in srgb, ${color} ${Math.round(t * 100)}%, var(--heat-zero))`;

/** The strongest cells take the full colour with white text. In between, neither white nor dark text reads well. */
const FULL = 0.78;
const shade = (color: string, t: number) => (t > FULL ? { fill: color, text: "#ffffff" } : { fill: tint(color, t), text: COLORS.ink });

/** Heatmap colour for a value from −1 to 1: red below zero, neutral at zero, blue above. */
export function heatColor(x: number): { fill: string; text: string } {
  const t = Math.min(1, Math.abs(x)) ** 0.8;
  return shade(x < 0 ? QUARTILE[4].fill : QUARTILE[1].fill, t);
}

/** Single-hue steps, strong to faint, for ordered groups such as company size. */
export const STEPS = [
  { fill: "var(--q1)", text: "#ffffff" },
  { fill: "var(--step-2)", text: "var(--step-2-text)" },
  { fill: "var(--q2)", text: COLORS.ink },
  { fill: "var(--c-grid)", text: COLORS.ink },
] as const;

/** One hue from faint to strong, for values that only run upwards from zero. */
export function sequentialColor(x: number): { fill: string; text: string } {
  const t = Math.max(0, Math.min(1, x));
  return shade(QUARTILE[1].fill, t);
}

/** Each category has one colour wherever categories are compared. */
export const FAMILY_COLOR = { "Share funds": COLORS.fund, "Index funds and ETFs": COLORS.green, "Mixed funds": COLORS.median, "Debt funds": COLORS.violet, Other: COLORS.quiet } as const;
/** The three company-size indexes on the landing page. */
export const SIZE_COLORS = [COLORS.fund, COLORS.median, COLORS.green] as const;

/** Colours for up to four funds, given by slot so a fund keeps its colour when another leaves. */
export const SLOTS = [COLORS.fund, COLORS.median, COLORS.green, COLORS.violet] as const;
