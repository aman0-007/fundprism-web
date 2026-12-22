import type { Holding, Security } from "@/types";

export interface AttributionMonth {
  fund: Holding[];
  benchmark: Holding[];
  /** Index of this month in securityReturns. */
  month: number;
  /** Actual net fund return for the month. */
  fundReturn: number;
}

export interface Attribution {
  benchmark: number;
  allocation: number;
  selection: number;
  interaction: number;
  /** Costs, cash income and rounding: what holdings alone do not explain. */
  residual: number;
  fund: number;
  /** The same linked effects, split by sector. */
  sectors: SectorEffect[];
}

export interface SectorEffect {
  sector: string;
  allocation: number;
  selection: number;
  interaction: number;
  /** Average weight over the period. */
  fundWeight: number;
  benchmarkWeight: number;
  /** The month with the largest combined effect, before linking. */
  biggest: SectorMonth;
}

/** The figures behind one sector's effects in one month. */
export interface SectorMonth {
  /** Index of the month in securityReturns. */
  month: number;
  fundWeight: number;
  benchmarkWeight: number;
  fundReturn: number;
  benchmarkReturn: number;
  /** Return of the whole benchmark. */
  market: number;
  effect: number;
}

const CASH = "Cash";

function bySector(holdings: Holding[], returns: number[][], securities: Security[], month: number) {
  const out = new Map<string, { w: number; r: number }>();
  let invested = 0;
  for (const [id, w] of holdings) {
    const sector = securities[id].sector;
    const cell = out.get(sector) ?? { w: 0, r: 0 };
    cell.w += w;
    cell.r += w * returns[id][month];
    out.set(sector, cell);
    invested += w;
  }
  for (const cell of out.values()) cell.r = cell.w ? cell.r / cell.w : 0;
  out.set(CASH, { w: 1 - invested, r: 0 });
  return out;
}

/**
 * Brinson-Fachler attribution by sector. Each month's effects are scaled by the
 * benchmark's growth before it and the fund's growth after it, so the linked
 * effects add up exactly to the difference in compounded returns.
 */
export function attribution(
  months: AttributionMonth[],
  returns: number[][],
  securities: Security[],
): Attribution {
  const monthly = months.map((m) => {
    const f = bySector(m.fund, returns, securities, m.month);
    const b = bySector(m.benchmark, returns, securities, m.month);
    let rb = 0;
    for (const c of b.values()) rb += c.w * c.r;
    let allocation = 0;
    let selection = 0;
    let interaction = 0;
    const parts: (Pick<SectorEffect, "sector" | "allocation" | "selection" | "interaction"> & { inputs: SectorMonth })[] = [];
    for (const sector of new Set([...f.keys(), ...b.keys()])) {
      const F = f.get(sector) ?? { w: 0, r: 0 };
      const B = b.get(sector) ?? { w: 0, r: rb };
      const fr = F.w ? F.r : B.r;
      const part = {
        sector,
        allocation: (F.w - B.w) * (B.r - rb),
        selection: B.w * (fr - B.r),
        interaction: (F.w - B.w) * (fr - B.r),
      };
      const inputs = { month: m.month, fundWeight: F.w, benchmarkWeight: B.w, fundReturn: fr, benchmarkReturn: B.r, market: rb, effect: part.allocation + part.selection + part.interaction };
      parts.push({ ...part, inputs });
      allocation += part.allocation;
      selection += part.selection;
      interaction += part.interaction;
    }
    const residual = m.fundReturn - rb - allocation - selection - interaction;
    return { rb, rf: m.fundReturn, allocation, selection, interaction, residual, parts };
  });

  const total = { allocation: 0, selection: 0, interaction: 0, residual: 0 };
  const sectors = new Map<string, SectorEffect>();
  let benchBefore = 1;
  let fundAfter = monthly.reduce((g, m) => g * (1 + m.rf), 1);
  const fund = fundAfter - 1;
  for (const m of monthly) {
    fundAfter /= 1 + m.rf;
    const k = benchBefore * fundAfter;
    total.allocation += m.allocation * k;
    total.selection += m.selection * k;
    total.interaction += m.interaction * k;
    total.residual += m.residual * k;
    for (const p of m.parts) {
      const sum = sectors.get(p.sector) ?? { sector: p.sector, allocation: 0, selection: 0, interaction: 0, fundWeight: 0, benchmarkWeight: 0, biggest: p.inputs };
      sum.allocation += p.allocation * k;
      sum.selection += p.selection * k;
      sum.interaction += p.interaction * k;
      sum.fundWeight += p.inputs.fundWeight / monthly.length;
      sum.benchmarkWeight += p.inputs.benchmarkWeight / monthly.length;
      if (Math.abs(p.inputs.effect) > Math.abs(sum.biggest.effect)) sum.biggest = p.inputs;
      sectors.set(p.sector, sum);
    }
    benchBefore *= 1 + m.rb;
  }
  return { benchmark: benchBefore - 1, ...total, fund, sectors: [...sectors.values()] };
}

export interface Contribution {
  /** Index into Market.securities. */
  id: number;
  /** Part of the fund's return that came from this holding. */
  value: number;
  averageWeight: number;
  monthsHeld: number;
  /** The month that added or took away the most. `growth` is the fund's value at its start, from 1. */
  biggest: { month: number; growth: number; weight: number; ownReturn: number; value: number };
}

/**
 * Splits the fund's compounded return between its holdings. Each month's
 * contribution grows with the fund's value at the start of that month, so the
 * parts add up to the total return before costs and cash income.
 */
export function contributions(months: AttributionMonth[], returns: number[][]): Contribution[] {
  const out = new Map<number, Contribution>();
  let value = 1;
  for (const m of months) {
    for (const [id, w] of m.fund) {
      const ownReturn = returns[id][m.month];
      const now = { month: m.month, growth: value, weight: w, ownReturn, value: value * w * ownReturn };
      const c = out.get(id) ?? { id, value: 0, averageWeight: 0, monthsHeld: 0, biggest: now };
      c.value += now.value;
      c.monthsHeld++;
      if (Math.abs(now.value) > Math.abs(c.biggest.value)) c.biggest = now;
      c.averageWeight += w / months.length;
      out.set(id, c);
    }
    value *= 1 + m.fundReturn;
  }
  return [...out.values()].sort((a, b) => b.value - a.value);
}
