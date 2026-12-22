export type Quartile = 1 | 2 | 3 | 4;

export interface Ranked {
  rank: number;
  count: number;
  quartile: Quartile;
  /** Value minus the peer median. */
  gapToMedian: number;
}

export function median(x: number[]): number {
  const s = [...x].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Quartile = ceiling(rank ÷ eligible funds × 4). */
export function quartileOf(rank: number, count: number): Quartile {
  return Math.ceil((rank / count) * 4) as Quartile;
}

/** Ranks highest first. Funds without a value stay null and are not counted. */
export function rankPeers(values: (number | null)[]): (Ranked | null)[] {
  const eligible = values.filter((v): v is number => v !== null);
  if (!eligible.length) return values.map(() => null);
  const mid = median(eligible);
  return values.map((v) => {
    if (v === null) return null;
    const rank = 1 + eligible.filter((e) => e > v).length;
    return {
      rank,
      count: eligible.length,
      quartile: quartileOf(rank, eligible.length),
      gapToMedian: v - mid,
    };
  });
}

/**
 * Cuts a line where it crosses `level`, adding the exact crossing points.
 * Points are [milliseconds, value], because a crossing can fall between dates.
 * Each point goes to the part it belongs to; the other part gets null there.
 */
export function splitAtLevel(dates: string[], values: number[], level: number) {
  const above: [number, number | null][] = [];
  const below: [number, number | null][] = [];
  values.forEach((v, i) => {
    const time = Date.parse(dates[i]);
    if (i > 0 && (values[i - 1] - level) * (v - level) < 0) {
      const before = Date.parse(dates[i - 1]);
      const cross = before + ((level - values[i - 1]) / (v - values[i - 1])) * (time - before);
      above.push([cross, level]);
      below.push([cross, level]);
    }
    above.push([time, v >= level ? v : null]);
    below.push([time, v <= level ? v : null]);
  });
  return { above, below };
}

export interface Band {
  quartile: Quartile;
  from: number;
  to: number;
}

/** Stretches of a value scale held by each quartile. Edges fall halfway between neighbours. */
export function quartileBands(points: { value: number; quartile: Quartile }[]): Band[] {
  const sorted = [...points].sort((a, b) => a.value - b.value);
  const bands: Band[] = [];
  sorted.forEach((p, i) => {
    const last = bands[bands.length - 1];
    if (last && last.quartile === p.quartile) last.to = p.value;
    else {
      const edge = i ? (sorted[i - 1].value + p.value) / 2 : p.value;
      if (last) last.to = edge;
      bands.push({ quartile: p.quartile, from: edge, to: p.value });
    }
  });
  return bands;
}
