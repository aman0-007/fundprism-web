/** Small helpers for the sentences of a Prism review. */

/** Keeps the sentences that apply. */
export const say = (...lines: (string | false | null | undefined)[]): string[] => lines.filter((x): x is string => !!x);

/** Place of `own` among `values`, 1 is best. Ties share the better place. */
export function placeIn(values: number[], own: number, lowerIsBetter = false) {
  return { rank: 1 + values.filter((v) => (lowerIsBetter ? v < own : v > own)).length, count: values.length };
}

/** "A", "A and B", "A, B and C", or "A, B and 4 more". */
export function list(names: string[], most = 3): string {
  const shown = names.length > most ? [...names.slice(0, most - 1), `${names.length - most + 1} more`] : names;
  return shown.length < 2 ? (shown[0] ?? "") : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
}

export const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
export const share = <T>(x: T[], test: (v: T, i: number) => boolean) => x.filter(test).length / x.length;
/** "1 fund" or "3 funds". */
export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** "No fund", "1 of 27 funds" or "3 of 27 funds", with the verb that fits. */
export const better = (place: { rank: number; count: number }, one: string, many: string, group = "funds") =>
  place.rank === 1 ? `No fund ${one}` : `${place.rank - 1} of ${place.count} ${group} ${place.rank === 2 ? one : many}`;
/** "once", "twice" or "5 times". */
export const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
/** Returns over more than a year are shown as yearly averages. */
export const isYearly = (period: string) => period.endsWith("Y") && period !== "1Y";
/** Periods long enough to say something about a fund. */
export const isLong = (period: string) => period.endsWith("Y") && parseInt(period) >= 3;
