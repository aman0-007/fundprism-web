export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MINUS = "\u2212";
/** Uses a true minus sign, and drops it from values that round to zero. */
const fix = (s: string) => (/[1-9]/.test(s) ? s.replace("-", MINUS) : s.replace("-", ""));

export const pct = (x: number, dp = 1) => `${fix((x * 100).toFixed(dp))}%`;
export const signedPct = (x: number, dp = 1) => (x > 0 ? "+" : "") + pct(x, dp);
/** Difference between two percentages, in percentage points. */
export const points = (x: number, dp = 1) => `${Number((x * 100).toFixed(dp)) > 0 ? "+" : ""}${fix((x * 100).toFixed(dp))} pts`;
export const num = (x: number, dp = 2) => fix(x.toFixed(dp));
export const rupees = (x: number) => `₹${Math.round(x).toLocaleString("en-IN")}`;
/** Formats a figure that may be missing, saying so when it is. */
export const given = <T>(v: T | null | undefined, format: (v: T) => string, missing = "Not available") => (v === null || v === undefined ? missing : format(v));
export const crore = (x: number) => `₹${Math.round(x).toLocaleString("en-IN")} cr`;
export const signedCrore = (x: number) => (Math.round(x) < 0 ? `${MINUS}${crore(-x)}` : `+${crore(x)}`);
/** Short form for axes and bar ends: 45,000 crore becomes 45K. */
export const compactCrore = (x: number) => (Math.abs(x) >= 1e5 ? `${num(x / 1e5, 1)}L` : Math.abs(x) >= 1000 ? `${num(x / 1000, x % 1000 ? 1 : 0)}K` : num(x, 0));

export function day(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}
export function monthYear(iso: string): string {
  return `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;
}
export function duration(days: number): string {
  if (days < 60) return `${days} days`;
  const months = Math.round(days / 30.44);
  if (months < 24) return `${months} months`;
  return `${(days / 365.25).toFixed(1)} years`;
}
/** "2026-09-30" becomes "Jul to Sep 2026". */
export function quarter(end: string): string {
  const last = Number(end.slice(5, 7)) - 1;
  return `${MONTHS[last - 2]} to ${MONTHS[last]} ${end.slice(0, 4)}`;
}
