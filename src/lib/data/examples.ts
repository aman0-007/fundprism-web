import "server-only";
import { EXAMPLE_FUND } from "@/config/universe";
import type { CategoryId } from "@/types";
import { fundsIn, getFund, getFunds, getMarket } from "./load";

const bySize = (id: CategoryId) => [...fundsIn(id)].sort((a, b) => (b.aum ?? 0) - (a.aum ?? 0));
const short = (name: string) => name.replace(/ Fund$/, "");

/** An Indian company many funds own, to ask about. Reliance if it is there, as nearly everyone knows it. */
function knownCompany(): string {
  const { securities } = getMarket();
  const count = new Map<number, number>();
  for (const f of getFunds()) for (const [s] of getFund(f.id).portfolio?.holdings ?? []) if (securities[s].kind === "equity") count.set(s, (count.get(s) ?? 0) + 1);
  const ranked = [...count].sort((a, b) => b[1] - a[1]).map(([s]) => securities[s].name);
  return (ranked.find((n) => /^reliance ind/i.test(n)) ?? ranked[0]).replace(/[ ,]*(ltd|limited)\.?$/i, "");
}

/** Questions that are sure to have an answer, because they are made from today's funds. */
export function askExamples() {
  const flexi = getFund(EXAMPLE_FUND.id).meta.name;
  const other = bySize("flexi-cap").find((f) => f.id !== EXAMPLE_FUND.id)!.name;
  const [small, small2] = bySize("small-cap").map((f) => f.name);
  const [mid] = bySize("mid-cap").map((f) => f.name);
  const company = knownCompany();
  return [
    { title: "Compare funds", text: "Two to four funds, with charts for only those.", questions: [`Compare ${short(flexi)} and ${short(other)}`, `${short(small)} vs ${short(small2)}`] },
    { title: "Find similar funds", text: "By the companies they own and how they move.", questions: [`Funds similar to ${short(small)}`] },
    { title: "Analyse one fund", text: "What stands out, then every chart.", questions: [`Analyse ${short(mid)}`, `How risky is ${short(small)}?`] },
    { title: "See who owns a company", text: "Every fund that holds it, and how much.", questions: [`Which funds own ${company}?`] },
    { title: "Filter the list", text: "By cost, size, risk, or one year’s return.", questions: ["Small cap funds with cost under 0.7%", "Calmest large cap funds", "Which flexi cap funds fell least in 2020?"] },
    { title: "Understand a figure", text: "In plain words, with the fund’s own number.", questions: ["What is a Sharpe ratio?", `Expense ratio of ${short(flexi)}`] },
  ];
}
