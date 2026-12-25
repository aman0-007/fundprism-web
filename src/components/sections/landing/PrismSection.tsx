"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/layout/Logo";
import { AskBoxLink } from "@/components/sections/ask/AskBox";
import { askHref } from "@/config/navigation";
import { COLORS } from "@/config/theme";
import { pct } from "@/lib/format";

interface Props {
  fund: string;
  capture: { up: number; down: number };
  /** The chart's real review. */
  review: string;
  questions: string[];
}

const SKELETON_MS = 1100;

/** Introduces the two places Prism helps: the review on every chart, and the page that takes questions. */
export function PrismSection({ fund, capture, review, questions }: Props) {
  const demo = useRef<HTMLDivElement>(null);
  const [waiting, setWaiting] = useState(true);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setWaiting(false);
    let timer: ReturnType<typeof setTimeout>;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      timer = setTimeout(() => setWaiting(false), SKELETON_MS);
    }, { threshold: 0.4 });
    seen.observe(demo.current!);
    return () => {
      seen.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const bars: [string, number, string][] = [["When the index rose", capture.up, COLORS.fund], ["When the index fell", capture.down, COLORS.below]];
  return (
    <div className="prism-band">
      <section className="mx-auto max-w-7xl px-4 py-14 sm:py-20 sm:px-6">
        <h2 className="text-3xl sm:text-4xl">Not sure what a chart is telling you?</h2>
        <p className="mt-3 max-w-prose text-lg text-[var(--band-muted)]">Prism puts it in plain words. Everything it says comes from the figures on this site, so it never makes up a number.</p>
        <div className="mt-8 grid sm:mt-12 grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-12 lg:grid-cols-2">
          <div className="flex flex-col">
            <h3 className="text-2xl">Prism review</h3>
            <p className="mt-2 max-w-prose text-[var(--band-muted)]">Select the prism in the corner of any fund chart. It tells you what stands out for that fund, in a few sentences.</p>
            <div ref={demo} className="card mt-7 flex flex-1 flex-col gap-5 p-5 text-ink sm:p-6">
              <div>
                <p className="font-semibold">Share of market rises and falls</p>
                <p className="text-sm text-muted">{fund}, last three years</p>
              </div>
              <div className="space-y-3">
                {bars.map(([name, value, color]) => (
                  <div key={name}>
                    <p className="flex justify-between text-sm"><span>{name}</span><span className="font-semibold">{pct(value, 0)}</span></p>
                    <span className="mt-1 block h-3 rounded-[3px] bg-mist"><span className="block h-full rounded-[3px]" style={{ width: `${Math.min(100, value * 80)}%`, background: color }} /></span>
                  </div>
                ))}
              </div>
              <div className="mt-auto rounded-[12px] border border-line bg-paper p-4 shadow-[0_18px_40px_-18px_rgb(28_37_56/0.35)]">
                <p className="flex items-center gap-2.5 text-[0.9375rem] font-semibold"><LogoMark className="h-4 w-auto" />Prism review</p>
                <p className="mt-1.5 leading-[1.65]"><span className={`review-text ${waiting ? "review-wait" : ""}`}>{review}</span></p>
              </div>
            </div>
          </div>
          <div className="flex flex-col">
            <h3 className="text-2xl">Ask Prism</h3>
            <p className="mt-2 max-w-prose text-[var(--band-muted)]">Type a question and get a page of charts for exactly that: compare funds, find similar ones, or see who owns a company.</p>
            <div className="mt-7 text-ink"><AskBoxLink suggestions={questions} /></div>
            <p className="mt-7 text-[var(--band-muted)]">Or try one of these</p>
            <ul className="mt-2 border-t border-[var(--band-line)]">
              {questions.map((q) => (
                <li key={q} className="border-b border-[var(--band-line)]">
                  <Link href={askHref(q)} className="block py-3 text-lg font-medium underline-offset-4 hover:underline">{q}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
