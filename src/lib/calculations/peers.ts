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
