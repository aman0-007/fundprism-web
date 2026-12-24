"use client";

import { useEffect, useState } from "react";
import { clearRecent, recentFunds } from "@/lib/recent";
import { clearShortlist, shortlist } from "@/lib/shortlist";
import { forget } from "@/lib/storedIds";

const THEME = "theme";
interface Saved {
  theme: string | null;
  stars: string[];
  recent: string[];
}

function read(): Saved {
  let theme: string | null = null;
  try {
    theme = localStorage.getItem(THEME);
  } catch {
    // Storage is blocked, so nothing is saved.
  }
  return { theme, stars: shortlist(), recent: recentFunds() };
}

/** Back to the light or dark setting of the device. */
function clearTheme() {
  forget(THEME);
  document.documentElement.dataset.theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** Shows what the site has saved in this browser, and removes it. */
export function SavedHere({ names }: { names: Record<string, string> }) {
  // Unknown until the page runs in the browser.
  const [saved, setSaved] = useState<Saved | null>(null);
  useEffect(() => setSaved(read()), []);
  const list = (ids: string[]) => ids.map((id) => names[id] ?? id).join(", ");
  const rows = [
    { name: "Shortlist", why: "The funds you starred", value: saved && list(saved.stars), clear: clearShortlist },
    { name: "Recent funds", why: "Up to six funds you opened, listed first in the search", value: saved && list(saved.recent), clear: clearRecent },
    { name: "Light or dark", why: "Only if you used the switch", value: saved?.theme === "dark" ? "Dark" : saved?.theme === "light" ? "Light" : "", clear: clearTheme },
  ];
  const remove = (...jobs: (() => void)[]) => {
    jobs.forEach((job) => job());
    setSaved(read());
  };
  const any = rows.some((r) => r.value);
  return (
    <section className="card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl">Saved in this browser now</h2>
          <p className="mt-1 text-muted" aria-live="polite">{saved === null ? "Looking" : any ? "This list is read from your own browser. It is not sent to us." : "Nothing is saved."}</p>
        </div>
        <button type="button" disabled={!any} onClick={() => remove(...rows.map((r) => r.clear))} className="rounded-card bg-action px-4 py-2.5 font-semibold text-white enabled:hover:bg-action-dark disabled:cursor-not-allowed disabled:opacity-45">Remove everything</button>
      </div>
      <dl className="mt-5 border-t border-line">
        {rows.map((r) => (
          <div key={r.name} className="flex items-center justify-between gap-4 border-b border-line py-4 last:border-0 last:pb-0">
            <div className="grid min-w-0 flex-1 gap-x-8 gap-y-1 md:grid-cols-[15rem_1fr]">
              <dt><span className="block font-semibold">{r.name}</span><span className="text-sm text-muted">{r.why}</span></dt>
              <dd className={`self-center break-words ${r.value ? "" : "text-muted"}`}>{r.value || "Nothing saved"}</dd>
            </div>
            {r.value && <button type="button" aria-label={`Remove ${r.name.toLowerCase()}`} onClick={() => remove(r.clear)} className="min-h-10 shrink-0 rounded-card border border-line px-3 text-sm font-semibold hover:border-brand hover:text-brand">Remove</button>}
          </div>
        ))}
      </dl>
    </section>
  );
}
