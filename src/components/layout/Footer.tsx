import Link from "next/link";
import { PAGES } from "@/config/navigation";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-line bg-paper">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_2fr]">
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
      </div>
    </footer>
  );
}
