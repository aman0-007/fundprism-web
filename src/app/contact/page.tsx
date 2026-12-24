import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ContactForm } from "@/components/sections/contact/ContactForm";
import { REPO_URL, pageMeta } from "@/config/site";
import { getFunds } from "@/lib/data/load";

export const metadata: Metadata = pageMeta({
  title: "Contact FundPrism",
  description: "Report a wrong figure or a problem, or send a question or an idea. Quick answers to the most common ones are here too.",
  path: "/contact/",
});

const linkClass = "font-medium text-brand underline underline-offset-4 hover:text-brand-dark";

const ANSWERS: [string, ReactNode][] = [
  ["Why is a return different from another site?", "Check the date first: figures here are to the last day with prices, and one day can move a one-year return by half a point or more. Then check the plan. FundPrism uses direct plans, which cost less and so return more than regular plans."],
  ["Why is a fund’s size different?", "We show the average for the latest quarter that AMFI has published. Many sites show the size on the last day of a month, so theirs is often newer."],
  ["Why does a fund have no holdings?", "The list we received was missing or did not add up to about 100%, so it is left out instead of being shown half complete."],
  ["Why is my fund not here?", <>The site covers ten kinds of share fund. Bond, hybrid, index and sector funds are not covered yet, and neither are funds under six months old. <Link href="/explore/" className={linkClass}>Explore</Link> lists every fund.</>],
  ["Can you tell me which fund to buy?", "No. FundPrism explains what happened and does not give advice. For advice, speak to an adviser registered with SEBI."],
  ["Something is wrong with my investment. Can you help?", "We hold no accounts and cannot see your investments. Contact the fund house, or the app you invested through."],
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">Tell us what you found</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">A wrong figure, something that does not work, or an idea. The answer may already be here.</p>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-x-10 gap-y-10 lg:grid-cols-[1.15fr_1fr]">
        <ContactForm funds={getFunds().map(({ id, name }) => ({ id, name }))} />
        <section>
          <h2 className="text-xl">Quick answers</h2>
          <div className="mt-2">
            {ANSWERS.map(([q, a]) => (
              <details key={q} className="group border-b border-line">
                <summary className="flex list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {q}<span aria-hidden="true" className="text-2xl leading-none font-normal text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-prose pb-5 text-muted">{a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-muted">You can also read <a href={`${REPO_URL}/issues`} className={linkClass}>what others have reported</a>.</p>
        </section>
      </div>
    </div>
  );
}
