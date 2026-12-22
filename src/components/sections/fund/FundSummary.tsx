import { PlainTable } from "@/components/ui/PlainTable";
import type { FundTab } from "@/config/navigation";
import { fundSummary } from "@/lib/data/summary";

export function FundSummary({ fund, tab }: { fund: string; tab: FundTab }) {
  const { heading, text, table } = fundSummary(fund, tab);
  return (
    <section className="card mt-5 p-5 sm:p-6">
      <h2 className="text-lg">{heading}</h2>
      <p className="mt-2 max-w-prose">{text.join(" ")}</p>
      {table && <div className="mt-4"><PlainTable {...table} label={heading} /></div>}
    </section>
  );
}
