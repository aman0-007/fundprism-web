import Link from "next/link";
import { fundHref } from "@/config/navigation";
import { EXAMPLE_FUND } from "@/config/universe";
import { HeroSearch } from "./HeroSearch";
import { PrismAnswers } from "./PrismAnswers";

/** `asOf` is the latest day with prices, already written out. `count` is the number of funds. */
export function Hero({ asOf, count }: { asOf: string; count: number }) {
  return (
    <div className="bg-paper">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-12 px-4 pt-14 pb-12 sm:px-6 lg:grid-cols-[5fr_6fr] lg:items-center lg:pt-16">
        <div>
          <h1 className="text-[2.5rem] leading-[1.08] sm:text-5xl xl:text-[3.5rem]">See what a fund’s return is made of</h1>
          <p className="mt-6 max-w-[44ch] text-lg text-muted">
            A return is one number with many stories behind it. FundPrism splits them apart and turns each one into a
            chart you can read.
          </p>
          <HeroSearch count={count} />
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/explore/" className="rounded-card bg-action px-5 py-3 font-semibold text-white hover:bg-action-dark">Explore the funds</Link>
            <Link href={fundHref(EXAMPLE_FUND.id, "overview")} className="rounded-card border border-field px-5 py-3 font-semibold hover:border-brand hover:text-brand">See one fund in depth</Link>
          </div>
          <p className="mt-5 text-sm text-muted">Free, with no login. Real Indian equity funds, with prices to {asOf}.</p>
        </div>

        <PrismAnswers />
      </div>
    </div>
  );
}
