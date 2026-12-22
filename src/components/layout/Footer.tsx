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
            Every fund, fund house, company, person and price on this site is invented. The data exists to show how the
            analysis works and says nothing about any real investment.
          </p>
          <p><Link href="/methods/#data" className="underline underline-offset-4 hover:text-ink">How the sample data was made</Link></p>
          <p>
            FundPrism explains performance. It does not recommend funds or give investment advice. Mutual fund
            investments are subject to market risks; read all scheme related documents carefully.
          </p>
        </div>
      </div>
    </footer>
  );
}
