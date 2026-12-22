import "server-only";
import type { FundMeta } from "@/types";
import { fundsIn, getFund } from "../load";
import { overviewData } from "../overview";

export interface FlowsData {
  meta: FundMeta;
  dates: string[];
  aum: number[];
  netFlow: number[];
  /** Change in assets by calendar year. */
  years: { label: string; opening: number; flow: number; market: number; closing: number }[];
  ter: number[];
  terMedian: number[];
  costs: { id: string; name: string; ter: number }[];
}

export function flowsData(id: string): FlowsData {
  const { meta, months } = getFund(id);
  const { ter, terMedian } = overviewData(id);
  const years: FlowsData["years"] = [];
  // The first month has no opening figure, so the change starts from its close.
  for (let i = 1; i < months.length; i++) {
    const year = months[i].month.slice(0, 4);
    const opening = months[i - 1].aum;
    let row = years.at(-1);
    if (!row || !row.label.startsWith(year)) years.push((row = { label: year, opening, flow: 0, market: 0, closing: 0 }));
    row.flow += months[i].netFlow;
    row.market += months[i].aum - opening - months[i].netFlow;
    row.closing = months[i].aum;
  }
  const last = months[months.length - 1].month;
  if (last.slice(5, 7) !== "12") years[years.length - 1].label += " so far";
  return {
    meta,
    dates: months.map((m) => m.month),
    aum: months.map((m) => m.aum),
    netFlow: months.map((m) => m.netFlow),
    years,
    ter: ter.values,
    terMedian: terMedian.values,
    costs: fundsIn(meta.category).map((f) => ({ id: f.id, name: f.name, ter: f.ter })).sort((a, b) => a.ter - b.ter),
  };
}
