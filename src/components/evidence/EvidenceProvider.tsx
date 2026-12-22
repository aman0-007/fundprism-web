"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { fundHref } from "@/config/navigation";
import { QUARTILE } from "@/config/theme";
import type { Evidence } from "@/lib/evidence";
import { PeerStrip } from "./PeerStrip";

const Context = createContext<(e: Evidence | null) => void>(() => {});

/** Returns a function that opens the panel for one figure. Passing null does nothing. */
export const useEvidence = () => useContext(Context);

export function EvidenceProvider({ children }: { children: ReactNode }) {
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const show = useCallback((e: Evidence | null) => {
    if (e) setEvidence(e);
  }, []);

  useEffect(() => {
    if (evidence && !dialog.current!.open) dialog.current!.showModal();
  }, [evidence]);
  // Following a link inside the panel should not leave it open over the new page.
  useEffect(() => dialog.current?.close(), [path]);

  return (
    <Context.Provider value={show}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="evidence-title"
        onClose={() => setEvidence(null)}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="evidence-panel"
      >
        {evidence && <Panel e={evidence} close={() => dialog.current!.close()} />}
      </dialog>
    </Context.Provider>
  );
}

function Panel({ e, close }: { e: Evidence; close: () => void }) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-paper px-5 py-4">
        <div>
          <p className="text-sm text-muted">{e.measure}</p>
          <h2 id="evidence-title" className="text-xl leading-tight">{e.title}</h2>
        </div>
        <button type="button" onClick={close} className="min-h-10 shrink-0 rounded-card border border-line px-3 font-medium hover:bg-mist">Close</button>
      </header>
      <div className="space-y-7 px-5 py-5">
        <div>
          <p className="display text-[2.75rem] leading-tight font-semibold">{e.value}</p>
          {e.place && (
            <p className="mt-2 flex items-center gap-2">
              <span className="rounded-[3px] px-2 py-0.5 text-sm font-bold" style={{ background: QUARTILE[e.place.quartile].fill, color: QUARTILE[e.place.quartile].text }}>Q{e.place.quartile}</span>
              Ranked {e.place.rank} of {e.place.count} in its category
            </p>
          )}
        </div>
        {e.strip && (
          <section>
            <h3 className="font-semibold">{e.strip.heading}</h3>
            <PeerStrip strip={e.strip} />
            <p className="mt-2 text-sm text-muted">{e.strip.note}</p>
          </section>
        )}
        <section>
          <h3 className="font-semibold">How it was worked out</h3>
          <dl className="mt-2 space-y-3 rounded-[10px] bg-canvas p-4">
            {e.working.map((w) => <div key={w.formula}><dt className="text-sm text-muted">{w.formula}</dt><dd className="font-medium break-words">{w.filled}</dd></div>)}
          </dl>
        </section>
        {e.facts.length > 0 && (
          <dl className="border-t border-line">
            {e.facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
          </dl>
        )}
        {e.list && (
          <details>
            <summary className="min-h-10 py-2 font-semibold text-brand underline underline-offset-4">{e.list.heading}</summary>
            <ol className="text-sm">
              {e.list.rows.map(([name, value, own]) => <li key={name} className={`flex justify-between gap-4 rounded-[3px] px-2 py-1.5 ${own ? "bg-mist font-bold" : ""}`}><span>{name}</span><span>{value}</span></li>)}
            </ol>
          </details>
        )}
        <p className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href={`/methods/#${e.method}`} className="font-medium text-brand underline underline-offset-4">Read the method</Link>
          {e.fundId && <Link href={fundHref(e.fundId, "overview")} onClick={close} className="font-medium text-brand underline underline-offset-4">Open this fund</Link>}
        </p>
        <p className="text-sm text-muted">Sample data. Figures are rounded, so the last digit can differ by one.</p>
      </div>
    </div>
  );
}

/** A figure in running text or a table that opens its evidence. */
export function EvidenceButton({ evidence, children, className = "", label }: { evidence: () => Evidence | null; children: ReactNode; className?: string; label?: string }) {
  const show = useEvidence();
  return (
    <button type="button" aria-haspopup="dialog" aria-label={label} onClick={() => show(evidence())} className={`evidence-value ${className}`}>
      {children}
    </button>
  );
}
