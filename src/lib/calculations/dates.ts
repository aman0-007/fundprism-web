/** Moves an ISO date by whole months, keeping month-ends as month-ends. */
export function addMonths(iso: string, months: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = daysInMonth(target.getUTCFullYear(), target.getUTCMonth());
  const isMonthEnd = d === daysInMonth(y, m - 1);
  target.setUTCDate(isMonthEnd ? last : Math.min(d, last));
  return target.toISOString().slice(0, 10);
}

function daysInMonth(year: number, month0: number): number {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

/** Index of the last date on or before `iso`, or -1 when history starts later. */
export function indexOnOrBefore(dates: string[], iso: string): number {
  let lo = 0;
  let hi = dates.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (dates[mid] <= iso) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

/** Indexes of the last observation in every calendar month. */
export function monthEndIndexes(dates: string[]): number[] {
  const out: number[] = [];
  for (let i = 0; i < dates.length; i++) {
    if (i === dates.length - 1 || dates[i].slice(0, 7) !== dates[i + 1].slice(0, 7)) out.push(i);
  }
  return out;
}

/** True when the month of `iso` still has weekdays to come, so its return is not final. */
export function isMonthOpen(iso: string): boolean {
  const day = new Date(`${iso}T00:00:00Z`);
  const month = day.getUTCMonth();
  for (;;) {
    day.setUTCDate(day.getUTCDate() + 1);
    if (day.getUTCMonth() !== month) return false;
    if (day.getUTCDay() % 6) return true;
  }
}

/** Like monthEndIndexes, without a last month that has not finished. */
export function fullMonthIndexes(dates: string[]): number[] {
  const ends = monthEndIndexes(dates);
  return ends.length && isMonthOpen(dates[dates.length - 1]) ? ends.slice(0, -1) : ends;
}
