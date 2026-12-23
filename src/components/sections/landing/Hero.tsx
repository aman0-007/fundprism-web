import Link from "next/link";
import { fundHref } from "@/config/navigation";
import { EXAMPLE_FUND } from "@/config/universe";
import { HeroSearch } from "./HeroSearch";
import { PrismAnswers } from "./PrismAnswers";

/** `asOf` is the latest day with prices, already written out. `count` is the number of funds. */
export function Hero({ asOf, count }: { asOf: string; count: number }) {
  return (
    <div className="bg-paper">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-4 px-4 pt-6 pb-7 sm:px-6 sm:pt-14 sm:pb-12 lg:grid-cols-[5fr_6fr] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-y-0 lg:pt-16">
        <div className="lg:row-start-2">
          <h1 className="text-[1.9375rem] leading-[1.1] sm:text-5xl sm:leading-[1.08] xl:text-[3.5rem]">See what a fund’s return is made of</h1>
          <p className="mt-3 max-w-[44ch] text-muted sm:mt-6 sm:text-lg">
            A return is one number with many stories behind it. FundPrism splits them apart and turns each one into a
            chart you can read.
          </p>
        </div>

        {/* Second on phones, so it is on the first screen. Beside the text on wide screens. */}
        <div className="min-w-0 sm:my-6 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:my-0 lg:self-center"><PrismAnswers /></div>

        <div className="lg:col-start-1 lg:row-start-3">
          <HeroSearch count={count} />
          <div className="mt-3 flex flex-wrap gap-2.5 text-center max-sm:text-[0.9375rem] sm:mt-4 sm:gap-3">
            <Link href="/explore/" className="rounded-card bg-action px-2 py-3 font-semibold whitespace-nowrap max-sm:flex-auto sm:px-5 text-white hover:bg-action-dark">Explore the funds</Link>
            <Link href={fundHref(EXAMPLE_FUND.id, "overview")} className="rounded-card border border-field px-2 py-3 font-semibold whitespace-nowrap max-sm:flex-auto sm:px-5 hover:border-brand hover:text-brand">See one fund in depth</Link>
          </div>
          <p className="mt-3 text-sm text-muted sm:mt-5">Free, with no login. Real Indian equity funds, with prices to {asOf}.</p>
        </div>
      </div>
    </div>
  );
}
