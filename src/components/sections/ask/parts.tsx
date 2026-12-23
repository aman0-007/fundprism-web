import type { ReactNode } from "react";

/** Asks another question from inside an answer. */
export type Ask = (question: string) => void;

export const shortName = (name: string) => name.replace(/ Fund$/, "");
export const plain = (company: string) => company.replace(/[ ,]*(ltd|limited)\.?$/i, "");

export function Chips({ label, items, ask }: { label: string; items: [text: string, question: string][]; ask: Ask }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="mr-1 text-muted">{label}</span>
      {items.map(([text, question]) => (
        <button key={question} type="button" onClick={() => ask(question)} className="min-h-10 rounded-full border border-line bg-paper px-4 text-left font-medium hover:border-brand hover:text-brand">{text}</button>
      ))}
    </div>
  );
}

/** What Prism understood, then the answer. */
export function Answer({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl sm:text-3xl">{title}</h2>
      {lead && <p className="mt-2 max-w-prose text-lg text-muted">{lead}</p>}
      {children && <div className="mt-6 space-y-5">{children}</div>}
    </section>
  );
}
