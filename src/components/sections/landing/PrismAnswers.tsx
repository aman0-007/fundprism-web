"use client";

import Link from "next/link";
import { useState, type FocusEvent, type PointerEvent } from "react";
import { fundHref, type FundTab } from "@/config/navigation";
import { EXAMPLE_FUND } from "@/config/universe";
import { isFaded, place, RAYS } from "./prism";
import motion from "./prism.module.css";
import { PrismArt } from "./PrismArt";

const example = (tab: FundTab) => fundHref(EXAMPLE_FUND.id, tab);
/** What a visitor can find out, in the order the rays leave the prism. */
const ANSWERS = [
  { title: "Where it ranks", text: "Against similar funds only", href: "/explore/" },
  { title: "How steady it is", text: "Every period, not one good year", href: example("overview") },
  { title: "How far it can fall", text: "The worst drops, and the way back", href: example("risk") },
  { title: "Why it won or lost", text: "The market, its style, or the manager", href: example("drivers") },
  { title: "What it costs you", text: "Fees next to every similar fund", href: example("flows") },
];

/** The prism and its five answers. Pointing at a ray or its answer fades the other four. */
export function PrismAnswers() {
  const [active, setActive] = useState<number | null>(null);
  /** Shared by each ray and its answer. Touch is left out, as a tap has no "leave". */
  const pointAt = (i: number) => ({
    onPointerEnter: (e: PointerEvent) => { if (e.pointerType !== "touch") setActive(i); },
    onPointerLeave: () => setActive(null),
  });
  const onFocus = (i: number) => (e: FocusEvent) => { if (e.target.matches(":focus-visible")) setActive(i); };

  return (
    <div className="flex min-w-0">
      <PrismArt active={active} pointAt={pointAt} />
      <ul className="grid w-[9.5rem] shrink-0 auto-rows-[3rem] sm:w-60 sm:auto-rows-[5.25rem]">
        {ANSWERS.map((a, i) => (
          <li key={a.title} className={motion.label} data-faded={isFaded(active, i)} style={place("--i", i)} {...pointAt(i)}>
            <Link href={a.href} onFocus={onFocus(i)} onBlur={() => setActive(null)} className="flex h-full flex-col justify-center pl-3 sm:pl-4">
              <span className={`font-semibold decoration-2 underline-offset-4 sm:text-lg ${active === i ? "underline" : ""}`} style={{ textDecorationColor: RAYS[i] }}>{a.title}</span>
              <span className="text-sm leading-snug text-muted max-sm:hidden">{a.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
