import type { Metadata } from "next";
import { AskView } from "@/components/sections/ask/AskView";
import { pageMeta } from "@/config/site";
import { askExamples } from "@/lib/data/examples";

export const metadata: Metadata = pageMeta({
  title: "Ask Prism: compare and analyse mutual funds by typing",
  description: "Type a question about Indian mutual funds and get charts: compare up to four funds, find similar ones, see which funds own a company, or learn what a figure means.",
  path: "/ask/",
});

export default function AskPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <h1 className="text-3xl sm:text-[2.625rem]">Ask Prism</h1>
      <p className="mt-3 max-w-prose text-muted sm:text-lg">Type what you want to know about a fund. Prism finds the right funds and charts. Every figure comes from the same data as the rest of the site.</p>
      <AskView examples={askExamples()} />
    </div>
  );
}
