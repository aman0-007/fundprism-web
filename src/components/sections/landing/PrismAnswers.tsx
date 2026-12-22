"use client";

import Link from "next/link";
import { useState, type FocusEvent, type PointerEvent } from "react";
import { isFaded, place, RAYS, ROW } from "./prism";
import motion from "./prism.module.css";
import { PrismArt } from "./PrismArt";

/** What a visitor can find out, in the order the rays leave the prism. */
const ANSWERS = [
  { title: "Where it ranks", text: "Against similar funds only", href: "/explore/" },
  { title: "How steady it is", text: "Every period, not one good year", href: "/funds/satpura-flexi-cap/" },
  { title: "How far it can fall", text: "The worst drops, and the way back", href: "/funds/satpura-flexi-cap/risk/" },
  { title: "Why it won or lost", text: "Sectors, stock picks and costs", href: "/funds/satpura-flexi-cap/attribution/" },
  { title: "What it costs you", text: "Fees next to every similar fund", href: "/funds/satpura-flexi-cap/flows/" },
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
      <ul className="w-[10.5rem] shrink-0 sm:w-60">
        {ANSWERS.map((a, i) => (
          <li key={a.title} className={motion.label} data-faded={isFaded(active, i)} style={{ height: ROW, ...place("--i", i) }} {...pointAt(i)}>
            <Link href={a.href} onFocus={onFocus(i)} onBlur={() => setActive(null)} className="flex h-full flex-col justify-center pl-3 sm:pl-4">
              <span className={`font-semibold decoration-2 underline-offset-4 sm:text-lg ${active === i ? "underline" : ""}`} style={{ textDecorationColor: RAYS[i] }}>{a.title}</span>
              <span className="text-sm leading-snug text-muted">{a.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
