"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FundPicker } from "@/components/search/FundPicker";
import { CopyLink } from "@/components/ui/CopyLink";
import { Loading } from "@/components/ui/Loading";
import { NumberField } from "@/components/ui/NumberField";
import { Segmented } from "@/components/ui/Segmented";
import { fundHref } from "@/config/navigation";
import { EXAMPLE_FUND, INDEXES, categoryById } from "@/config/universe";
import { addMonths, indexOnOrBefore, isMonthOpen } from "@/lib/calculations/dates";
import { FILES, useFiles, type MarketFile, type NavFile } from "@/lib/data/client";
import { day } from "@/lib/format";
import type { FundMeta, Series } from "@/types";
import { CALCS, DEFAULTS, type CalcId, type InputId, type Inputs } from "./calculations";
import { RESULTS, type LabData } from "./results";
import { ANSWER, Unavailable } from "./Result";

type Fund = Pick<FundMeta, "id" | "name" | "category">;
interface Props {
  funds: Fund[];
  firstDate: string;
  asOf: string;
}
interface Choice {
  fund: string;
  /** "index" for the fund's own index, "index:<code>" or a fund id. */
  versus: string;
  calc: CalcId;
  from: string;
  to: string;
  inputs: Inputs;
}

const field = "mt-1 block min-h-11 w-full rounded-card border border-field bg-paper px-3 text-base font-normal";
const isDate = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

/** Reads a shared link. Anything missing or wrong falls back to the starting choice. */
function fromAddress(search: string, start: Choice, funds: Fund[], firstDate: string): Choice {
  const q = new URLSearchParams(search);
  const known = (id: string | null) => !!id && funds.some((f) => f.id === id);
  const versus = q.get("vs");
  const inputs = { ...start.inputs };
  const between = (key: "amount" | "monthly" | "stepUp" | "rf" | "shock", lo: number, hi: number) => {
    const v = Number(q.get(key));
    if (q.has(key) && v >= lo && v <= hi) inputs[key] = v;
  };
  between("amount", 500, 1e9);
  between("monthly", 100, 1e7);
  between("stepUp", 0, 50);
  between("rf", 0, 20);
  between("shock", 5, 90);
  for (const [key, allowed] of [["window", "1 3 5"], ["confidence", "90 95 99"], ["horizon", "1 5 21"]] as const) {
    const v = q.get(key);
    if (v && allowed.split(" ").includes(v)) inputs[key] = v;
  }
  const inRange = (d: string | null, fallback: string) => (isDate(d) && d >= firstDate && d <= start.to ? d : fallback);
  return {
    fund: known(q.get("fund")) ? q.get("fund")! : start.fund,
    versus: known(versus) || (versus?.startsWith("index:") && INDEXES.some((x) => `index:${x.code}` === versus)) ? versus! : "index",
    calc: CALCS.find((c) => c.id === q.get("calc"))?.id ?? start.calc,
    from: inRange(q.get("from"), start.from),
    to: inRange(q.get("to"), start.to),
    inputs,
  };
}

export function LabView({ funds, firstDate, asOf }: Props) {
  const start: Choice = { fund: EXAMPLE_FUND.id, versus: "index", calc: "sip", from: addMonths(asOf, -60), to: asOf, inputs: DEFAULTS };
  const [choice, setChoice] = useState(start);
  const [ready, setReady] = useState(false);
  const set = (part: Partial<Choice>) => setChoice((c) => ({ ...c, ...part }));
  const setInput = (part: Partial<Inputs>) => setChoice((c) => ({ ...c, inputs: { ...c.inputs, ...part } }));

  useEffect(() => {
    setChoice((c) => fromAddress(window.location.search, c, funds, firstDate));
    setReady(true);
  }, [funds, firstDate]);

  const fund = funds.find((f) => f.id === choice.fund)!;
  const calc = CALCS.find((c) => c.id === choice.calc)!;

  // Keep the address in step, so the page can be bookmarked or shared.
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams({ fund: choice.fund, vs: choice.versus, calc: choice.calc, from: choice.from, to: choice.to });
    for (const i of calc.inputs) if (choice.inputs[i] !== DEFAULTS[i]) q.set(i, String(choice.inputs[i]));
    window.history.replaceState(null, "", `?${q}`);
  }, [choice, ready, calc]);

  const category = categoryById(fund.category);
  const indexes = [
    { id: "index", name: `Its own index, ${category.benchmarkName}` },
    ...INDEXES.filter((x) => x.code !== category.benchmark).map((x) => ({ id: `index:${x.code}`, name: x.name })),
  ];
  const otherFund = choice.versus.startsWith("index") ? null : choice.versus;
  const files = useFiles<MarketFile | NavFile>([FILES.market, FILES.fund(choice.fund, "nav"), ...(otherFund ? [FILES.fund(otherFund, "nav")] : [])]);

  const { data, problem, started } = useMemo((): { data: LabData | null; problem: string | null; started: string | null } => {
    if (files.status !== "ready") return { data: null, problem: null, started: null };
    const [market, own, other] = files.data as [MarketFile, NavFile, NavFile | undefined];
    const code = choice.versus === "index" ? categoryById(fund.category).benchmark : choice.versus.replace("index:", "");
    const index = market.benchmarks[code];
    const versus: [number[], number] = other ? [other.nav, other.startIndex] : [index.values, index.startIndex];
    const first = Math.max(own.startIndex, versus[1]);
    const a = Math.max(first, indexOnOrBefore(market.dates, choice.from));
    const b = indexOnOrBefore(market.dates, choice.to);
    if (b - a < 21) return { data: null, started: null, problem: `Choose an end date at least a month after ${day(market.dates[a])}.` };
    const cut = (values: number[], startIndex: number, end = b): Series => ({ dates: market.dates.slice(a, end + 1), values: values.slice(a - startIndex, end + 1 - startIndex) });
    // Step back to the last month-end when the end date falls inside a month.
    let full = b;
    const month = market.dates[b].slice(0, 7);
    const cutShort = b + 1 < market.dates.length ? market.dates[b + 1].startsWith(month) : isMonthOpen(market.dates[b]);
    while (cutShort && full > a && market.dates[full].startsWith(month)) full--;
    return {
      problem: null,
      started: first > indexOnOrBefore(market.dates, choice.from) ? market.dates[first] : null,
      data: {
        fund: cut(own.nav, own.startIndex),
        other: cut(...versus),
        fundMonths: cut(own.nav, own.startIndex, full),
        otherMonths: cut(...versus, full),
        fundName: fund.name,
        otherName: otherFund ? funds.find((f) => f.id === otherFund)!.name : INDEXES.find((x) => x.code === code)!.name,
      },
    };
  }, [files, choice.from, choice.to, choice.versus, fund, otherFund, funds]);

  const View = RESULTS[choice.calc];
  const span = [12, 36, 60, 120].find((m) => choice.to === asOf && choice.from === addMonths(asOf, -m));

  const controls: Record<InputId, React.ReactNode> = {
    amount: <NumberField label="Amount, ₹" value={choice.inputs.amount} onChange={(amount) => setInput({ amount })} min={500} max={1e9} step={500} />,
    monthly: <NumberField label="Payment each month, ₹" value={choice.inputs.monthly} onChange={(monthly) => setInput({ monthly })} min={100} max={1e7} step={100} />,
    stepUp: <NumberField label="Raise it every year by" unit="%" value={choice.inputs.stepUp} onChange={(stepUp) => setInput({ stepUp })} min={0} max={50} />,
    rf: <NumberField label="Risk-free rate" unit="% a year" value={choice.inputs.rf} onChange={(rf) => setInput({ rf })} min={0} max={20} step={0.1} />,
    window: <Pick label="Holding period" options={[["1", "1 year"], ["3", "3 years"], ["5", "5 years"]]} value={choice.inputs.window} onChange={(window) => setInput({ window })} />,
    confidence: <Pick label="Confidence" options={[["90", "90%"], ["95", "95%"], ["99", "99%"]]} value={choice.inputs.confidence} onChange={(confidence) => setInput({ confidence })} />,
    horizon: <Pick label="Length of time" options={[["1", "One day"], ["5", "One week"], ["21", "One month"]]} value={choice.inputs.horizon} onChange={(horizon) => setInput({ horizon })} />,
    shock: (
      <NumberField
        label="Fall in the comparison"
        unit="%"
        value={choice.inputs.shock}
        onChange={(shock) => setInput({ shock })}
        min={5}
        max={90}
        step={5}
      />
    ),
  };

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div>
        {/* On phones the main result stays under the header while the choices are changed. Result fills it. */}
        <div id={ANSWER} aria-hidden="true" className="sticky top-16 z-10 mb-4 min-h-[4.25rem] lg:hidden" />
        <form className="space-y-5 card p-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto" onSubmit={(e) => e.preventDefault()} aria-label="Choices">
          <FundPicker
            label="Fund"
            name={fund.name}
            current={choice.fund}
            onPick={(id) => setChoice((c) => ({ ...c, fund: id, versus: c.versus === id ? "index" : c.versus }))}
          />
          <FundPicker
            label="Compare with"
            name={otherFund ? funds.find((f) => f.id === otherFund)!.name : indexes.find((o) => o.id === choice.versus)?.name ?? indexes[0].name}
            current={choice.versus}
            taken={[choice.fund]}
            extra={[{ heading: "Indexes", options: indexes }]}
            onPick={(versus) => set({ versus })}
          />
          <label className="block text-sm font-medium">
            Calculation
            <select value={choice.calc} onChange={(e) => set({ calc: e.target.value as CalcId })} className={field}>
              {CALCS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          {calc.inputs.map((i) => <div key={i}>{controls[i]}</div>)}
          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">Dates</legend>
            <Segmented
              label="Quick period"
              options={[{ id: "12", name: "1Y" }, { id: "36", name: "3Y" }, { id: "60", name: "5Y" }, { id: "120", name: "10Y" }]}
              value={span ? String(span) : ("" as string)}
              onChange={(m) => set({ from: addMonths(asOf, -Number(m)), to: asOf })}
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-sm">From<input type="date" value={choice.from} min={firstDate} max={choice.to} onChange={(e) => isDate(e.target.value) && e.target.value >= firstDate && e.target.value <= asOf && set({ from: e.target.value })} className={`${field} px-2 text-sm`} /></label>
              <label className="text-sm">To<input type="date" value={choice.to} min={choice.from} max={asOf} onChange={(e) => isDate(e.target.value) && e.target.value >= firstDate && e.target.value <= asOf && set({ to: e.target.value })} className={`${field} px-2 text-sm`} /></label>
            </div>
          </fieldset>
          <CopyLink />
        </form>
      </div>

      <div className="min-w-0" aria-live="polite" aria-busy={files.status === "loading"}>
        <div className="mb-6">
          <h2 className="text-2xl">{calc.question}</h2>
          <p className="mt-2 text-muted">
            <Link href={fundHref(choice.fund, "overview")} className="font-medium text-ink underline underline-offset-4 hover:text-brand">{fund.name}</Link>
            {data && ` against ${data.otherName}, ${day(data.fund.dates[0])} to ${day(data.fund.dates.at(-1)!)}.`}
            {started && ` One of them has no prices before ${day(started)}, so the calculation starts there.`}
          </p>
        </div>
        {files.status !== "ready" && <Loading files={files} what="fund prices" shape={{ stats: 4, cards: ["wide"] }} />}
        {problem && <Unavailable>{problem}</Unavailable>}
        {data && <View data={data} inputs={choice.inputs} />}
      </div>
    </div>
  );
}

function Pick({ label, options, value, onChange }: { label: string; options: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={field}>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  );
}
