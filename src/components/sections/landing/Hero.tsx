import Link from "next/link";
import { place, RAYS, ROW } from "./prism";
import { PrismArt } from "./PrismArt";
import motion from "./prism.module.css";

/** What a visitor can find out, in the order the rays leave the prism. */
const ANSWERS = [
  { title: "Where it ranks", text: "Against similar funds only", href: "/explore/" },
  { title: "How steady it is", text: "Every period, not one good year", href: "/funds/satpura-flexi-cap/" },
  { title: "How far it can fall", text: "The worst drops, and the way back", href: "/funds/satpura-flexi-cap/risk/" },
  { title: "Why it won or lost", text: "Sectors, stock picks and costs", href: "/funds/satpura-flexi-cap/attribution/" },
  { title: "What it costs you", text: "Fees next to every similar fund", href: "/funds/satpura-flexi-cap/flows/" },
];

export function Hero() {
  return (
    <div className="bg-paper">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-12 px-4 pt-14 pb-12 sm:px-6 lg:grid-cols-[5fr_6fr] lg:items-center lg:pt-16">
        <div>
          <h1 className="text-[2.5rem] leading-[1.08] sm:text-5xl xl:text-[3.5rem]">See what a fund’s return is made of</h1>
          <p className="mt-6 max-w-[44ch] text-lg text-muted">
            A return is one number with many stories behind it. FundPrism splits them apart and turns each one into a
            chart you can read.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/explore/" className="rounded-card bg-action px-5 py-3 font-semibold text-white hover:bg-action-dark">Explore the funds</Link>
            <Link href="/funds/satpura-flexi-cap/" className="rounded-card border border-field px-5 py-3 font-semibold hover:border-brand hover:text-brand">See one fund in depth</Link>
          </div>
          <p className="mt-5 text-sm text-muted">Free, with no login. All funds and figures are sample data.</p>
        </div>

        <div className="flex min-w-0">
          <PrismArt />
          <ul className="w-[10.5rem] shrink-0 sm:w-60">
            {ANSWERS.map((a, i) => (
              <li key={a.title} className={motion.label} style={{ height: ROW, ...place("--i", i) }}>
                <Link href={a.href} className="group flex h-full flex-col justify-center pl-3 sm:pl-4">
                  <span className="font-semibold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-lg" style={{ textDecorationColor: RAYS[i] }}>{a.title}</span>
                  <span className="text-sm leading-snug text-muted">{a.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
