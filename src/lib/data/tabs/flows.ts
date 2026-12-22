import "server-only";
import type { FundData, FundMeta, Quarter } from "@/types";
import { fundsIn, getFund } from "../load";

export interface FlowsData {
  meta: FundMeta;
  quarters: Quarter[];
  /** Change in assets by calendar year; the split is null when a quarter's flow is not known. */
  years: { label: string; opening: number; flow: number | null; market: number | null; closing: number }[];
  ter: FundData["ter"];
  costs: { id: string; name: string; ter: number }[];
}

export function flowsData(id: string): FlowsData {
  const { meta, quarters, ter } = getFund(id);
  const years: FlowsData["years"] = [];
  // The first quarter has no opening figure, so the change starts from its close.
  for (let i = 1; i < quarters.length; i++) {
    const { end, aum, flow } = quarters[i];
    let row = years.at(-1);
    if (!row || row.label !== end.slice(0, 4)) years.push((row = { label: end.slice(0, 4), opening: quarters[i - 1].aum, flow: 0, market: 0, closing: 0 }));
    row.closing = aum;
    row.flow = row.flow === null || flow === null ? null : row.flow + flow;
    row.market = row.flow === null ? null : row.closing - row.opening - row.flow;
  }
  if (years.length && quarters.at(-1)!.end.slice(5, 7) !== "12") years.at(-1)!.label += " so far";
  return {
    meta, quarters, years, ter,
    costs: fundsIn(meta.category).flatMap((f) => (f.ter === null ? [] : [{ id: f.id, name: f.name, ter: f.ter }])).sort((a, b) => a.ter - b.ter),
  };
}
