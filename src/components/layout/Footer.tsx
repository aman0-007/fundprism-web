import Link from "next/link";
import { PAGES, SITE_PAGES, categoryHref } from "@/config/navigation";
import { CATEGORIES } from "@/config/universe";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-paper">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1.6fr]">
        <div>
          <Logo />
          <ul className="mt-5 grid grid-cols-2 gap-2">
            {PAGES.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="text-muted hover:text-brand hover:underline hover:underline-offset-4">{p.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <nav aria-label="Fund categories">
          <h2 className="font-semibold">Fund categories</h2>
          <ul className="mt-3 grid grid-cols-2 gap-2">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link href={categoryHref(c.id)} className="text-muted hover:text-brand hover:underline hover:underline-offset-4">{c.name.replace(" (tax saver)", "")}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-prose space-y-3 text-sm text-muted">
          <p>
            Prices, assets and expense ratios are published by AMFI. Holdings come from the funds’ monthly lists. They
            can contain errors, so check anything important with the fund house.
          </p>
          <p><Link href="/methods/#data" className="underline underline-offset-4 hover:text-ink">Where the data comes from</Link></p>
          <p>
            FundPrism explains performance. It does not recommend funds or give investment advice, and past returns say little about future ones. Mutual fund
            investments are subject to market risks; read all scheme related documents carefully.
          </p>
        </div>
        <nav aria-label="About this site" className="border-t border-line pt-6 md:col-span-full">
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            {SITE_PAGES.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="tap text-muted hover:text-brand hover:underline hover:underline-offset-4">{p.name}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
