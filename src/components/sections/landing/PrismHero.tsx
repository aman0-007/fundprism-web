"use client";

import Link from "next/link";
import { useState } from "react";
import { FundSelect } from "@/components/ui/FundSelect";
import { pct, points } from "@/lib/format";
import type { FundMeta } from "@/types";

export interface PrismFund extends Pick<FundMeta, "id" | "name" | "category" | "assetClass"> {
  total: number;
  market: number;
  sectors: number;
  picks: number;
  costs: number;
}

/** Lighter versions of the chart colours, for the dark background. */
const RAYS = { market: "#7fa4f8", groups: "#4fcfae", picks: "#f3b65c", costs: "#b9a0f5" };

const H = 340;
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
const NARROW = { width: 140, apex: [46, 104], left: 8, right: 84, base: 236, lineIn: "M2 188 L26 182" };

function Beams({ parts, label, shape, className }: { parts: Part[]; label: string; shape: typeof WIDE; className: string }) {
  // Beam width is to scale: one percentage point is equally thick in every beam.
  const scale = 26 / Math.max(...parts.map((p) => Math.abs(p.value)), 0.01);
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
            strokeLinecap="butt"
            strokeDasharray={p.value < 0 ? "7 5" : undefined}
            className="transition-[stroke-width] duration-500"
          />
        );
      })}
      <path d={shape.lineIn} stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
      <path d={`M${ax} ${ay} L${shape.right} ${shape.base} H${shape.left} Z`} fill="#232d47" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
    </svg>
  );
}

export function PrismHero({ funds, initialId, period }: { funds: PrismFund[]; initialId: string; period: string }) {
  const [id, setId] = useState(initialId);
  const fund = funds.find((f) => f.id === id)!;
  const debt = fund.assetClass === "debt";
  const parts: Part[] = [
    { name: "The market", detail: "What the category index returned", value: fund.market, color: RAYS.market, text: pct(fund.market) },
    { name: debt ? "Issuer types" : "Sector choices", detail: `Holding more or less of some ${debt ? "issuer types" : "sectors"}`, value: fund.sectors, color: RAYS.groups, text: points(fund.sectors) },
    { name: debt ? "Bond choices" : "Stock choices", detail: `Which ${debt ? "bonds" : "companies"} it held inside each one`, value: fund.picks, color: RAYS.picks, text: points(fund.picks) },
    { name: "Costs and cash", detail: "Fees, and money not invested", value: fund.costs, color: RAYS.costs, text: points(fund.costs) },
  ];
  const summary = `${fund.name} returned ${pct(fund.total)}: ${parts.map((p) => `${p.name} ${p.text}`).join(", ")}.`;

  return (
    <div className="bg-deep text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-12 px-4 pt-14 pb-12 sm:px-6 lg:grid-cols-[5fr_6fr] lg:items-center lg:pt-20">
        <div>
          <h1 className="text-[2.5rem] leading-[1.08] sm:text-5xl xl:text-[3.5rem]">See what a fund’s return is made of</h1>
          <p className="mt-6 max-w-[44ch] text-lg text-haze">
            FundPrism turns mutual fund numbers into charts you can read. See where a fund ranks, how badly it has
            fallen and why it beat or missed its index.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/explore/" className="rounded-card bg-brand-bright px-5 py-3 font-semibold hover:bg-brand">Explore the funds</Link>
            <Link href={`/funds/${id}/`} className="rounded-card border border-white/25 px-5 py-3 font-semibold hover:bg-white/10">See one fund in depth</Link>
          </div>
          <p className="mt-5 text-sm text-haze">Free, with no login. All funds and figures are sample data.</p>
        </div>

        <figure className="min-w-0 rounded-[18px] border border-white/10 bg-white/[0.045] p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div>
              <p className="text-sm text-haze">{period}</p>
              <p className="display text-5xl font-semibold" aria-live="polite">{pct(fund.total)}</p>
            </div>
            <div className="w-full sm:w-60"><FundSelect funds={funds} value={id} onChange={setId} label="Choose a fund to split" /></div>
          </div>
          <div className="mt-4 flex" style={{ height: H }}>
            <Beams parts={parts} label={summary} shape={WIDE} className="hidden sm:block" />
            <Beams parts={parts} label={summary} shape={NARROW} className="sm:hidden" />
            <ul className="w-[9.5rem] shrink-0 pl-3 sm:w-48 sm:pl-4">
              {parts.map((p) => (
                <li key={p.name} className="flex flex-col justify-center" style={{ height: ROW }}>
                  <span className="text-sm text-haze">{p.name}</span>
                  <span className="text-lg leading-tight font-semibold">{p.text}</span>
                  <span className="mt-0.5 text-xs leading-snug text-haze">{p.detail}</span>
                </li>
              ))}
            </ul>
          </div>
          <figcaption className="mt-3 text-sm text-haze">Thicker beams are bigger. A dashed beam took away from the return.</figcaption>
        </figure>
      </div>
    </div>
  );
}
