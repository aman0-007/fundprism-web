"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/layout/Logo";

export const askHref = (question: string, about: string[] = []) => `/ask/?q=${encodeURIComponent(question)}${about.length ? `&of=${about.join(",")}` : ""}`;

interface Props {
  /** The question on screen, shown in the box. */
  value?: string;
  onAsk: (question: string) => void;
  /** Called when someone is about to type, so the answers' data can start loading. */
  onReady?: () => void;
}

export function AskBox({ value = "", onAsk, onReady }: Props) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) onAsk(text.trim());
      }}
      className="flex items-center gap-2 rounded-[14px] border border-field bg-paper p-2 pl-4 shadow-[var(--shadow)] focus-within:border-brand"
    >
      <LogoMark className="h-[1.375rem] w-auto shrink-0 max-sm:hidden" />
      <input
        type="text"
        aria-label="Ask Prism a question"
        placeholder="Compare HDFC Flexi Cap and Parag Parikh"
        maxLength={200}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="go"
        value={text}
        onFocus={onReady}
        onChange={(e) => setText(e.target.value)}
        className="min-h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted sm:px-2"
      />
      <button type="submit" className="min-h-12 shrink-0 rounded-[9px] bg-action px-5 font-semibold text-white hover:bg-action-dark">Ask</button>
    </form>
  );
}

/** The box on other pages: opens the Ask Prism page with the question. */
export function AskBoxLink() {
  const router = useRouter();
  return <AskBox onAsk={(q) => router.push(askHref(q))} onReady={() => router.prefetch("/ask/")} />;
}
