"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PrismLoader } from "@/components/layout/Logo";
import { Loading } from "@/components/ui/Loading";
import { askHref } from "@/config/navigation";
import type { AskFile, Understood } from "@/lib/ask/types";
import { understand } from "@/lib/ask/understand";
import { FILES, useFiles } from "@/lib/data/client";
import { AskBox } from "./AskBox";
import { AdviceAnswer, CategoriesAnswer, CompanyAnswer, CompareAnswer, ExplainAnswer, FundAnswer, ListAnswer, MissingAnswer, OwnersAnswer, SimilarAnswer, WhichAnswer } from "./answers";
import { Answer, Chips, shortName, type Ask } from "./parts";

export interface Example {
  title: string;
  text: string;
  questions: string[];
}
interface Asked {
  question: string;
  /** Funds of the question before, which "it" and "these" point to. */
  about: string[];
}

/** Reads the question from the address, so an answer can be shared and the back button works. */
function fromAddress(): Asked {
  const p = new URLSearchParams(window.location.search);
  return { question: (p.get("q") ?? "").trim().slice(0, 200), about: p.get("of")?.split(",").filter(Boolean).slice(0, 4) ?? [] };
}
const fundsOf = (a: Understood) => ("ids" in a ? a.ids : "id" in a && a.id ? [a.id] : []);

export function AskView({ examples }: { examples: Example[] }) {
  const [asked, setAsked] = useState<Asked | null>(null);
  const [early, setEarly] = useState(false);
  const result = useRef<HTMLDivElement>(null);
  const files = useFiles<AskFile>(early || asked?.question ? [FILES.ask] : []);
  const file = files.status === "ready" ? (files.data[0] ?? null) : null;

  useEffect(() => {
    const read = () => setAsked(fromAddress());
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  /** One from each kind of question first, then the rest. */
  const suggestions = useMemo(() => [0, 1].flatMap((i) => examples.flatMap((e) => e.questions[i] ?? [])), [examples]);

  const answer = useMemo(() => {
    if (!file || !asked?.question) return null;
    const known = asked.about.filter((id) => file.funds.some((f) => f.id === id));
    return understand(asked.question, file, known);
  }, [file, asked]);

  const about = answer ? fundsOf(answer) : [];
  const key = about.join();
  const ask: Ask = useCallback((question) => {
    const next = { question, about: key ? key.split(",") : [] };
    window.history.pushState(null, "", `${window.location.pathname}${askHref(next.question, next.about).slice("/ask/".length)}`);
    setAsked(next);
    result.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [key]);

  return (
    <>
      <div className="mt-7 max-w-3xl"><AskBox suggestions={suggestions} value={asked?.question ?? ""} onAsk={ask} onReady={() => setEarly(true)} /></div>
      <div ref={result} tabIndex={-1} aria-live="polite" className="mt-10 outline-none">
        {!asked?.question ? (
          <Examples examples={examples} ask={ask} />
        ) : files.status === "failed" ? (
          <Loading files={files} what="the fund data" tall={false} />
        ) : !answer || !file ? (
          <p className="grid min-h-64 place-content-center justify-items-center gap-3 text-muted"><PrismLoader className="h-14 w-auto" />Reading your question</p>
        ) : (
          <div key={asked.question + asked.about.join()} className="arrive">
            <Reading answer={answer} file={file} question={asked.question} ask={ask} />
            {answer.unused && <p className="mb-8 max-w-prose border-l-2 border-brand pl-4">You asked about {answer.unused}, but these are the latest figures. For past years Prism only has returns and falls.</p>}
            <Shown answer={answer} file={file} question={asked.question} examples={examples} ask={ask} />
          </div>
        )}
      </div>
    </>
  );
}

function Shown({ answer: a, file, question, examples, ask }: { answer: Understood; file: AskFile; question: string; examples: Example[]; ask: Ask }) {
  switch (a.kind) {
    case "compare": return <CompareAnswer intent={a} file={file} ask={ask} />;
    case "similar": return <SimilarAnswer intent={a} file={file} ask={ask} />;
    case "fund": return <FundAnswer intent={a} file={file} ask={ask} />;
    case "company": return <CompanyAnswer intent={a} file={file} ask={ask} />;
    case "list": return <ListAnswer intent={a} file={file} ask={ask} />;
    case "explain": return <ExplainAnswer intent={a} file={file} ask={ask} />;
    case "advice": return <AdviceAnswer intent={a} file={file} ask={ask} />;
    case "owners": return <OwnersAnswer intent={a} file={file} ask={ask} />;
    case "categories": return <CategoriesAnswer intent={a} file={file} ask={ask} />;
    case "missing": return <MissingAnswer intent={a} file={file} ask={ask} />;
    case "which": return <WhichAnswer question={question} file={file} ask={ask} />;
    default: return (
      <Answer title="Prism did not understand that" lead="It looks for the name of a fund, a company or a measure. Check the spelling, or start from one of these.">
        <Examples examples={examples} ask={ask} />
      </Answer>
    );
  }
}

/** When a short name could mean several funds, says which one was taken and offers the rest. */
function Reading({ answer, file, question, ask }: { answer: Understood; file: AskFile; question: string; ask: Ask }) {
  const name = (id: string) => shortName(file.funds.find((f) => f.id === id)!.name);
  const unsure = answer.mentions.filter((m) => m.others.length);
  if (!unsure.length) return null;
  /** The same question with this fund's full name in place of the short one. */
  const instead = (id: string, other: string) => {
    if (answer.kind === "compare") return `Compare ${answer.ids.map((x) => name(x === id ? other : x)).join(", ")}`;
    const said = answer.mentions.find((m) => m.id === id)!.said;
    const at = question.toLowerCase().indexOf(said);
    return at < 0 ? `Analyse ${name(other)}` : `${question.slice(0, at)}${name(other)}${question.slice(at + said.length)}`;
  };
  return (
    <div className="mb-8 space-y-2">
      {unsure.map((m) => <Chips key={m.id} label={`“${m.said}” was read as ${name(m.id)}. Or did you mean`} ask={ask} items={m.others.map((o) => [name(o), instead(m.id, o)])} />)}
    </div>
  );
}

function Examples({ examples, ask }: { examples: Example[]; ask: Ask }) {
  return (
    <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
      {examples.map((e) => (
        <li key={e.title}>
          <h2 className="text-lg">{e.title}</h2>
          <p className="mt-1 text-muted">{e.text}</p>
          <ul className="mt-3 border-t border-line">
            {e.questions.map((q) => (
              <li key={q} className="border-b border-line"><button type="button" onClick={() => ask(q)} className="min-h-11 w-full py-2.5 text-left font-medium text-brand hover:underline hover:underline-offset-4">{q}</button></li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
