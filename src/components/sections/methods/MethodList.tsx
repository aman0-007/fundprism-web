"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { METHOD_COUNT, METHOD_GROUPS } from "@/config/methods";

export function MethodList() {
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return METHOD_GROUPS.map((g) => ({ ...g, methods: g.methods.filter((m) => words.every((w) => `${m.name} ${m.plain} ${g.name}`.toLowerCase().includes(w))) })).filter((g) => g.methods.length);
  }, [query]);
  const count = groups.reduce((n, g) => n + g.methods.length, 0);

  // A link to one measure should show it even while a search is typed.
  useEffect(() => {
    const clear = () => setQuery("");
    window.addEventListener("hashchange", clear);
    return () => window.removeEventListener("hashchange", clear);
  }, []);

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <div className="self-start lg:sticky lg:top-24">
        <label className="block text-sm font-medium">
          Find a measure
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className="mt-1 block min-h-11 w-full rounded-card border border-[#c8d0de] bg-paper px-3 text-base font-normal" />
        </label>
        <p className="mt-2 text-sm text-muted" aria-live="polite">{count} of {METHOD_COUNT} measures</p>
        <nav aria-label="Groups of measures" className="mt-4 hidden lg:block">
          <ul className="space-y-1">
            {groups.map((g) => <li key={g.id}><a href={`#group-${g.id}`} className="block py-1.5 text-muted hover:text-brand">{g.name}</a></li>)}
          </ul>
        </nav>
      </div>
      <div className="min-w-0 space-y-14">
        {groups.length === 0 && (
          <p className="border-y border-line py-8">No measure matches “{query}”. <button type="button" onClick={() => setQuery("")} className="font-medium text-brand underline underline-offset-4">Clear the search</button></p>
        )}
        {groups.map((g) => (
          <section key={g.id} id={`group-${g.id}`}>
            <h2 className="text-2xl">{g.name}</h2>
            <div className="card mt-4 overflow-hidden">
              {g.methods.map((m) => (
                <article key={m.id} id={m.id} className="grid gap-x-10 gap-y-3 border-b border-line px-5 py-6 last:border-0 target:bg-mist sm:px-6 md:grid-cols-[1fr_1.2fr]">
                  <div>
                    <h3 className="text-lg">{m.name}</h3>
                    <p className="mt-2">{m.plain}</p>
                    <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      <Link href={m.where.href} className="font-medium text-brand underline underline-offset-4">See it: {m.where.name}</Link>
                      {m.lab && <Link href={`/lab/?calc=${m.lab}`} className="font-medium text-brand underline underline-offset-4">Try it in Fund Lab</Link>}
                    </p>
                  </div>
                  <div>
                    <p className="rounded-card bg-canvas px-4 py-3 leading-relaxed font-medium">{m.formula}</p>
                    <p className="mt-3 px-4 text-sm text-muted">{m.care}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
