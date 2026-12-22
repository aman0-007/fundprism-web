"use client";

import Link from "next/link";
import { useState } from "react";
import { FundSelect } from "@/components/ui/FundSelect";
import { COLORS } from "@/config/theme";
import { pct, points } from "@/lib/format";
import type { FundMeta } from "@/types";

export interface PrismFund extends Pick<FundMeta, "id" | "name" | "category" | "assetClass"> {
  total: number;
  market: number;
  sectors: number;
  picks: number;
  costs: number;
}

const H = 360;
const ROW = H / 4;

interface Part {
  name: string;
  detail: string;
  value: number;
  color: string;
  text: string;
}

/** Prism drawing for each screen size: apex, base corners and the incoming line. */
const WIDE = { width: 480, apex: [202, 62], left: 94, right: 310, base: 278, lineIn: "M0 214 L170 180" };
const NARROW = { width: 190, apex: [58, 104], left: 8, right: 108, base: 256, lineIn: "M0 196 L40 186" };

function Beams({ parts, label, shape, className }: { parts: Part[]; label: string; shape: typeof WIDE; className: string }) {
  // Beam width is to scale: one percentage point is equally thick in every beam.
  const scale = 30 / Math.max(...parts.map((p) => Math.abs(p.value)), 0.01);
  const [ax, ay] = shape.apex;
  return (
    <svg viewBox={`0 0 ${shape.width} ${H}`} preserveAspectRatio="xMaxYMid slice" className={`h-full min-w-0 flex-1 ${className}`} role="img" aria-label={label}>
      {parts.map((p, i) => {
        // Start just inside the prism's right face, spread evenly down it.
        const t = 0.32 + i * 0.16;
        const x0 = ax + (shape.right - ax) * t - 14;
        const y0 = ay + (shape.base - ay) * t;
        const y1 = ROW * (i + 0.5);
        const mid = (x0 + shape.width) / 2;
        return (
          <path
            key={p.name}
            d={`M ${x0} ${y0} C ${mid} ${y0}, ${mid} ${y1}, ${shape.width} ${y1}`}
            fill="none"
            stroke={p.color}
            strokeWidth={Math.max(2, Math.abs(p.value) * scale)}
            strokeDasharray={p.value < 0 ? "7 5" : undefined}
            className="transition-[stroke-width] duration-500"
          />
        );
      })}
      <path d={shape.lineIn} stroke={COLORS.ink} strokeWidth="5" />
      <path d={`M${ax} ${ay} L${shape.right} ${shape.base} H${shape.left} Z`} fill={COLORS.ink} />
    </svg>
  );
}

export function PrismHero({ funds, initialId, period }: { funds: PrismFund[]; initialId: string; period: string }) {
  const [id, setId] = useState(initialId);
  const fund = funds.find((f) => f.id === id)!;
  const debt = fund.assetClass === "debt";
  const parts: Part[] = [
    { name: "The market", detail: "What the category index returned", value: fund.market, color: COLORS.fund, text: pct(fund.market) },
    { name: debt ? "Issuer types" : "Sector choices", detail: `Holding more or less of some ${debt ? "issuer types" : "sectors"}`, value: fund.sectors, color: COLORS.green, text: points(fund.sectors) },
    { name: debt ? "Bond choices" : "Stock choices", detail: `Which ${debt ? "bonds" : "companies"} it held inside each one`, value: fund.picks, color: COLORS.median, text: points(fund.picks) },
    { name: "Costs and cash", detail: "Fees, and money not invested", value: fund.costs, color: COLORS.violet, text: points(fund.costs) },
  ];
  const summary = `${fund.name} returned ${pct(fund.total)}: ${parts.map((p) => `${p.name} ${p.text}`).join(", ")}.`;

  return (
    <div className="bg-mist">
      <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-10 px-4 py-12 sm:px-6 lg:grid-cols-[5fr_7fr] lg:items-center lg:py-16">
        <div>
          <h1 className="text-4xl leading-[1.08] sm:text-5xl xl:text-6xl">See what a fund’s return is made of</h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted">
            One return figure hides several stories. FundPrism separates them, ranks each fund against its own category
            and shows the working. It is free, with no login.
          </p>
          <div className="mt-7 max-w-sm">
            <FundSelect funds={funds} value={id} onChange={setId} label="Choose a fund to split" />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={`/funds/${id}/`} className="rounded-card bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark">
              Open this fund
            </Link>
            <Link href="/explore/" className="font-semibold underline underline-offset-4 hover:text-brand">
              Rank all 48 funds
            </Link>
          </div>
        </div>

        <figure className="min-w-0">
          <div className="flex items-end gap-3">
            <p className="wide text-5xl font-bold" aria-live="polite">{pct(fund.total)}</p>
            <p className="pb-1 text-sm text-muted">{fund.name}<br />{period}</p>
          </div>
          <div className="mt-2 flex" style={{ height: H }}>
            <Beams parts={parts} label={summary} shape={WIDE} className="hidden sm:block" />
            <Beams parts={parts} label={summary} shape={NARROW} className="sm:hidden" />
            <ul className="w-[10.5rem] shrink-0 pl-3 sm:w-60 sm:pl-4">
              {parts.map((p) => (
                <li key={p.name} className="flex flex-col justify-center" style={{ height: ROW }}>
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="font-semibold">{p.name}</span>
                    <span className="font-semibold">{p.text}</span>
                  </span>
                  <span className="text-xs leading-snug text-muted sm:text-sm">{p.detail}</span>
                </li>
              ))}
            </ul>
          </div>
          <figcaption className="mt-3 text-sm text-muted">
            Beam thickness is to scale. A dashed beam took away from the return. Sample data.
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
