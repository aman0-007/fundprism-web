import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SavedHere } from "@/components/sections/privacy/SavedHere";
import { pageMeta } from "@/config/site";
import { getFunds } from "@/lib/data/load";
import { day } from "@/lib/format";

export const metadata: Metadata = pageMeta({
  title: "Privacy",
  description: "FundPrism has no accounts, cookies, adverts or visitor tracking. See what is saved in your browser, and remove it.",
  path: "/privacy/",
});

/** Change this whenever the text below changes. */
const UPDATED = "2026-12-24";
const linkClass = "font-medium text-brand underline underline-offset-4 hover:text-brand-dark";

const SHORT = [
  ["No account", "There is nothing to sign up for, so we never ask for your name, email or phone number."],
  ["No tracking", "The site sets no cookies and has no adverts or visitor analytics."],
  ["No portfolio", "We do not ask what you own. Amounts you type in Fund Lab are worked out in your browser."],
];

const DETAILS: [string, ReactNode][] = [
  ["What your browser saves", "Your shortlist, the last funds you opened and your light or dark choice are kept in your browser, so they are there next time. The list above shows them. Clearing your browser’s site data removes them too."],
  ["What the server sees", "Like almost every website, the server that sends you a page receives your IP address, the time, the address of the page and the type of browser, and can keep them in a log. We use this only to keep the site running and safe, not to build a profile of you."],
  ["Questions to Ask Prism", "Your question is read and answered inside your browser, not by an AI service. It is also placed in the page’s address so that you can share the answer. When someone opens that address, the server sees it as part of the page asked for, so leave private details out of a question."],
  ["Links you share", "Links to Compare, Fund Lab and Ask Prism can hold the funds, amounts and dates you chose. Anyone with the link can see them."],
  ["Other websites", <>Links to GitHub take you to a site with its own privacy rules. Messages sent through the <Link href="/contact/" className={linkClass}>Contact page</Link> are posted there in public. A copy of this site is also hosted on GitHub Pages, where GitHub runs the server.</>],
  ["Changes and questions", <>If this page changes, the date at the top changes with it. To ask about it, use the <Link href="/contact/" className={linkClass}>Contact page</Link>.</>],
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">You can use FundPrism without telling us who you are</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">Last updated {day(UPDATED)}.</p>
      <dl className="card mt-8 grid gap-x-10 gap-y-5 p-6 md:grid-cols-3">
        {SHORT.map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="mt-1 text-muted">{v}</dd></div>)}
      </dl>
      <div className="mt-6"><SavedHere names={Object.fromEntries(getFunds().map((f) => [f.id, f.name]))} /></div>
      <section className="mt-14">
        <h2 className="text-2xl">The details</h2>
        <dl className="card mt-4 px-6">
          {DETAILS.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-line py-4 last:border-0 md:grid-cols-[14rem_1fr]"><dt className="font-semibold">{k}</dt><dd className="max-w-prose">{v}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
