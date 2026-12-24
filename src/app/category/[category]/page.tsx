import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/ui/JsonLd";
import { PlainTable } from "@/components/ui/PlainTable";
import { ABOUT_CATEGORY } from "@/config/categories";
import { categoryHref, fundHref } from "@/config/navigation";
import { breadcrumbs, pageMeta } from "@/config/site";
import { CATEGORIES, categoryById } from "@/config/universe";
import { median } from "@/lib/calculations/peers";
import { getMarket } from "@/lib/data/load";
import { categoryView } from "@/lib/data/views";
import { crore, day, given, num, pct } from "@/lib/format";
import type { CategoryId } from "@/types";

type Props = { params: Promise<{ category: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => CATEGORIES.map((c) => ({ category: c.id }));

const SHOWN = ["1Y", "3Y", "5Y"] as const;
const plain = (name: string) => name.replace(" (tax saver)", "");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, name } = categoryById((await params).category);
  const count = categoryView(id).rows.length;
  return pageMeta({
    title: `${plain(name)} mutual funds: all ${count} compared`,
    description: `All ${count} ${plain(name)} funds in India side by side: 1, 3 and 5-year returns, yearly cost and size. Direct plans, figures to ${day(getMarket().asOf)}.`,
    path: categoryHref(id),
  });
}

export default async function CategoryPage({ params }: Props) {
  const category = categoryById((await params).category);
  const name = plain(category.name);
  const view = categoryView(category.id as CategoryId);
  const middle = (p: (typeof SHOWN)[number]) => {
    const known = view.rows.flatMap((r) => r.cells[p]?.value ?? []);
    return known.length ? median(known) : null;
  };
  // By three-year return; funds too new for one follow, largest first.
  const rows = [...view.rows].sort((a, b) => (a.cells["3Y"]?.rank ?? 1e6) - (b.cells["3Y"]?.rank ?? 1e6) || (b.fund.aum ?? 0) - (a.fund.aum ?? 0));
  const ranked = rows.filter((r) => r.cells["3Y"]).length;
  const [index, mid] = [view.periods["3Y"].benchmark, middle("3Y")];
  return (
    <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 sm:pt-10">
      <JsonLd data={breadcrumbs([["Explore", "/explore/"], [`${name} funds`, categoryHref(category.id)]])} />
      <h1 className="text-3xl sm:text-[2.625rem]">{name} funds compared</h1>
      <div className="mt-3 max-w-prose space-y-3 text-muted sm:text-lg">
        <p>{ABOUT_CATEGORY[category.id]}</p>
        <p>
          {mid !== null && `The middle fund returned ${pct(mid)} a year over the last three years${index === null ? "" : `, against ${pct(index)} for the ${category.benchmarkName}`}. `}
          Figures are for direct plans, to {day(getMarket().asOf)}.
        </p>
      </div>
      <section className="card mt-8 p-5 sm:p-6">
        <h2 className="text-lg">All {rows.length} funds, by three-year return</h2>
        <p className="mt-1 mb-3 max-w-prose text-sm text-muted">
          Returns over one year are yearly averages, after costs.
          {ranked < rows.length && ` ${rows.length - ranked === 1 ? "One fund is" : `${rows.length - ranked} funds are`} under three years old and listed last.`} A high past return does not mean a high future one.
        </p>
        <PlainTable
          wide label={`${name} funds`}
          head={["Fund", "1 year", "3 years", "5 years", "Yearly cost", "Average assets"]}
          rows={[
            ...rows.map(({ fund, cells }) => [
              <Link key={fund.id} href={fundHref(fund.id, "overview")} className="hover:text-brand hover:underline hover:underline-offset-4">{fund.name}</Link>,
              ...SHOWN.map((p) => (cells[p] ? pct(cells[p].value) : "Too new")),
              given(fund.ter, (v) => `${num(v)}%`),
              given(fund.aum, crore),
            ]),
            [`${category.benchmarkName}, for comparison`, ...SHOWN.map((p) => given(view.periods[p].benchmark, pct)), "", ""],
          ]}
        />
      </section>
      <nav aria-label="Other categories" className="mt-10">
        <h2 className="text-lg">Other categories</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.id !== category.id).map((c) => (
            <li key={c.id}><Link href={categoryHref(c.id)} className="inline-block rounded-card border border-line bg-paper px-3 py-2 font-medium hover:border-brand hover:text-brand">{plain(c.name)}</Link></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
