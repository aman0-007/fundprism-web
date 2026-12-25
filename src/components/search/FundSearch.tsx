"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Loading } from "@/components/ui/Loading";
import { askHref, fundHref } from "@/config/navigation";
import { CATEGORIES } from "@/config/universe";
import { FILES, useFiles } from "@/lib/data/client";
import { crore } from "@/lib/format";
import { recentFunds } from "@/lib/recent";
import { shortlist } from "@/lib/shortlist";
import { searchFunds, type SearchFund } from "@/lib/search";
import { SearchIcon } from "./SearchIcon";

export interface Option {
  id: string;
  name: string;
  detail?: string;
}
export interface Group {
  heading: string;
  options: Option[];
}
export interface SearchRequest {
  title: string;
  /** The chosen option. Its category is listed first. */
  current?: string | null;
  /** Funds that cannot be chosen, because they are already in use. */
  taken?: string[];
  /** Choices other than funds, listed above them. */
  extra?: Group[];
  onPick: (id: string) => void;
  /** Takes the text to Ask Prism when no fund has that name. Left out where a fund has to be chosen. */
  onAsk?: (question: string) => void;
}

const Context = createContext<(r: SearchRequest) => void>(() => {});

/** Returns a function that opens the search to choose a fund. */
export const useFundSearch = () => useContext(Context);

/** Returns a function that opens the search to go to a fund's page. A tab that is open stays open. */
export function useGoToFund() {
  const open = useFundSearch();
  const router = useRouter();
  const [, section, fund, tab] = usePathname().split("/");
  return useCallback(() => {
    const here = section === "funds" ? fund : null;
    open({
      title: here ? "Switch fund" : "Find a fund",
      current: here,
      onPick: (id) => router.push(fundHref(id, (here && tab) || "overview"), { scroll: !here }),
      // The Ask Prism page reads its address when it opens, so there it is opened afresh.
      onAsk: (q) => (section === "ask" ? window.location.assign(`?q=${encodeURIComponent(q)}`) : router.push(askHref(q))),
    });
  }, [open, router, section, fund, tab]);
}

/** One search window for the whole site. */
export function FundSearchProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<SearchRequest | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (request && !dialog.current!.open) dialog.current!.showModal();
  }, [request]);
  return (
    <Context.Provider value={setRequest}>
      {children}
      <Shortcut />
      <dialog
        ref={dialog}
        aria-labelledby="fund-search-title"
        onClose={() => setRequest(null)}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="fund-search"
      >
        {request && <Panel request={request} close={() => dialog.current!.close()} />}
      </dialog>
    </Context.Provider>
  );
}

/** Opens the search with / or Ctrl+K (⌘K on a Mac). */
function Shortcut() {
  const open = useGoToFund();
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      const slash = e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey;
      const k = e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey;
      if ((!slash && !k) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      open();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return null;
}

const toOption = (f: SearchFund): Option => ({ id: f.id, name: f.name, detail: f.aum === null ? undefined : crore(f.aum) });

/** Before anything is typed: starred and recent funds, then every fund by category, starting with the one in use. */
function browse(funds: SearchFund[], { current, taken = [], extra = [] }: SearchRequest): Group[] {
  const own = (funds.find((f) => f.id === current) ?? funds.find((f) => f.id === taken[0]))?.category;
  const bySize = searchFunds(funds, "");
  const known = (ids: string[]) => ids.filter((id) => id !== current).flatMap((id) => funds.find((f) => f.id === id) ?? []).map(toOption);
  return [
    ...extra,
    { heading: "Your shortlist", options: known(shortlist()) },
    { heading: "Opened recently", options: known(recentFunds()).slice(0, 4) },
    ...[...CATEGORIES].sort((a, b) => Number(b.id === own) - Number(a.id === own)).map((c) => ({ heading: c.name, options: bySize.filter((f) => f.category === c.id).map(toOption) })),
  ].filter((g) => g.options.length);
}

function find(funds: SearchFund[], query: string, extra: Group[] = []): Group[] {
  const text = query.trim().toLowerCase();
  const found = searchFunds(funds, query);
  return [
    ...extra.map((g) => ({ ...g, options: g.options.filter((o) => o.name.toLowerCase().includes(text)) })),
    { heading: found.length === 1 ? "1 fund" : `${found.length} funds`, options: found.map(toOption) },
  ].filter((g) => g.options.length);
}

/** Stands for the question itself in the list of results. */
const ASK = "ask-prism";

function Panel({ request, close }: { request: SearchRequest; close: () => void }) {
  const files = useFiles<SearchFund[]>([FILES.funds]);
  const funds = files.status === "ready" ? files.data[0] : null;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const typed = query.trim() !== "";

  const groups = useMemo(() => {
    if (!funds) return [];
    if (!typed) return browse(funds, request);
    const found = find(funds, query, request.extra);
    return found.length || !request.onAsk ? found : [{ heading: "No fund has that name", options: [{ id: ASK, name: `Ask Prism: “${query.trim()}”` }] }];
  }, [funds, query, typed, request]);
  const options = groups.flatMap((g) => g.options);
  const open = (o: Option) => o.id === request.current || !request.taken?.includes(o.id);

  const type = (text: string) => {
    setQuery(text);
    setActive(text.trim() ? 0 : -1);
    list.current?.scrollTo(0, 0);
  };
  const pick = (o: Option | undefined) => {
    if (!o || !open(o)) return;
    close();
    if (o.id === ASK) request.onAsk?.(query.trim());
    else if (o.id !== request.current) request.onPick(o.id);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      pick(options[active]);
    }
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && options.length) {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? (active + 1) % options.length : (Math.max(active, 0) - 1 + options.length) % options.length;
      setActive(next);
      document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  };

  let row = -1;
  return (
    <div className="flex h-full max-h-[inherit] flex-col">
      <h2 id="fund-search-title" className="sr-only">{request.title}</h2>
      <div className="flex items-center gap-3 border-b border-line px-4 py-2.5">
        <SearchIcon className="size-5 text-muted" />
        <input
          type="text"
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 && active < options.length ? `${id}-${active}` : undefined}
          aria-label={`${request.title}: type a fund, category or fund house`}
          placeholder="Fund or fund house"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={200}
          value={query}
          onChange={(e) => type(e.target.value)}
          onKeyDown={onKeyDown}
          className="min-h-11 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted"
        />
        <button type="button" onClick={close} className="min-h-10 shrink-0 rounded-card border border-line px-3 font-medium hover:bg-mist">Close</button>
      </div>

      <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {files.status !== "ready" ? (
          <div className="p-5"><Loading files={files} what="the list of funds" /></div>
        ) : (
          <div id={`${id}-list`} role="listbox" aria-label="Funds" className="pb-2">
            {groups.map((g) => (
              <div key={g.heading} role="group" aria-label={g.heading}>
                <p aria-hidden="true" className="sticky top-0 z-10 bg-paper px-5 pt-3 pb-1.5 text-sm font-semibold text-muted">{g.heading}</p>
                {g.options.map((o) => {
                  const n = ++row;
                  const chosen = o.id === request.current;
                  return (
                    <div
                      key={o.id}
                      id={`${id}-${n}`}
                      role="option"
                      aria-selected={chosen}
                      aria-disabled={!open(o)}
                      onClick={() => pick(o)}
                      onPointerMove={() => active !== n && setActive(n)}
                      className={`mx-2 flex min-h-11 scroll-mt-10 items-center justify-between gap-4 rounded-card px-3 py-2 ${open(o) ? "cursor-pointer" : "cursor-default text-muted"} ${n === active ? "bg-mist" : ""}`}
                    >
                      <span className={chosen ? "font-semibold text-brand" : "font-medium"}>{o.name}</span>
                      <span className="shrink-0 text-right text-sm text-muted">{chosen ? "Current" : open(o) ? o.detail : "Already chosen"}</span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {funds && options[0]?.id === ASK && <p className="px-5 pt-2 pb-5 text-sm text-muted">Prism can compare funds, filter them, or say who owns a company.</p>}
        {funds && !options.length && (
          <p className="px-5 py-8">
            No fund matches “{query.trim()}”. Try the fund house, such as HDFC, or a category, such as small cap.
          </p>
        )}
      </div>
      <p role="status" className="sr-only">{funds && typed ? (options[0]?.id === ASK ? "No fund has that name. Press Enter to ask Prism." : `${options.length} results`) : ""}</p>
    </div>
  );
}
