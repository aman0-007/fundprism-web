"use client";

import { useState } from "react";
import { COLORS } from "@/config/theme";
import motion from "./journey.module.css";

export interface Stage {
  name: string;
  title: string;
  text: string;
  /** A live figure that goes with this stage. */
  figure: string;
  about: string;
}

const COLOR = [COLORS.fund, COLORS.green, COLORS.median, COLORS.violet];

/** A cut gem like the ones at the end of each ray on the home page. */
function Gem({ color, on }: { color: string; on: boolean }) {
  const mix = (percent: number, other: string) => `color-mix(in srgb, ${color} ${percent}%, ${other})`;
  const facets = [["M20 2 L38 20 L17 16Z", mix(78, "#ffffff")], ["M38 20 L20 38 L17 16Z", mix(86, "#0d1f4d")], ["M20 38 L2 20 L17 16Z", mix(62, "#0d1f4d")], ["M2 20 L20 2 L17 16Z", mix(48, "#ffffff")]];
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" strokeLinejoin="round" className={`size-9 transition-transform duration-200 sm:size-11 ${on ? "scale-110" : "scale-75 group-hover:scale-90"}`}>
      {facets.map(([d, fill]) => <path key={d} d={d} fill={fill} stroke="var(--paper)" strokeWidth="1.5" />)}
    </svg>
  );
}

/** How a price becomes a chart, one stage at a time. */
export function Journey({ stages }: { stages: Stage[] }) {
  const [at, setAt] = useState(0);
  const stage = stages[at];
  return (
    <div className="card p-5 sm:p-8">
      <div className="relative">
        <div aria-hidden="true" className={`${motion.line} absolute inset-x-[12.5%] top-[1.375rem] h-1 rounded-full sm:top-[1.625rem]`} style={{ background: `linear-gradient(90deg, ${COLOR.join(", ")})` }} />
        <div role="group" aria-label="Stages" className="relative grid grid-cols-4">
          {stages.map((s, i) => (
            <button key={s.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="group flex flex-col items-center gap-2 rounded-card py-1.5">
              <Gem color={COLOR[i]} on={i === at} />
              <span className={`text-sm font-semibold sm:text-base ${i === at ? "text-ink" : "text-muted group-hover:text-ink"}`}>{s.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div aria-live="polite">
        <div key={at} className={`${motion.answer} mt-6 grid gap-x-12 gap-y-5 border-t border-line pt-6 md:min-h-40 md:grid-cols-[1.6fr_1fr]`}>
          <div>
            <h3 className="text-xl">{stage.title}</h3>
            <p className="mt-2 max-w-prose text-muted">{stage.text}</p>
          </div>
          <p>
            <span className="display block text-2xl font-semibold sm:text-3xl">{stage.figure}</span>
            <span className="text-muted">{stage.about}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
