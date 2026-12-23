"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/layout/Logo";
import { useTyping } from "./useTyping";

export const askHref = (question: string, about: string[] = []) => `/ask/?q=${encodeURIComponent(question)}${about.length ? `&of=${about.join(",")}` : ""}`;

interface Props {
  /** The question on screen, shown in the box. */
  value?: string;
  onAsk: (question: string) => void;
  /** Called when someone is about to type, so the answers' data can start loading. */
  onReady?: () => void;
  /** Questions typed out in the empty box. Keep it the same array between renders. */
  suggestions: string[];
}

export function AskBox({ value = "", onAsk, onReady, suggestions }: Props) {
  const [text, setText] = useState(value);
  const [focused, setFocused] = useState(false);
  const showing = !text && !focused;
  const { question, typed } = useTyping(suggestions, showing);
  useEffect(() => setText(value), [value]);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        // With nothing typed, Ask takes the question being shown.
        onAsk(text.trim() || question);
      }}
      className="flex items-center gap-2 rounded-[14px] border border-field bg-paper p-2 pl-4 shadow-[var(--shadow)] focus-within:border-brand"
    >
      <LogoMark className="h-[1.375rem] w-auto shrink-0 max-sm:hidden" />
      <span className="relative flex min-w-0 flex-1">
        <input
          type="text"
          aria-label="Ask Prism a question"
          placeholder={showing ? "" : question}
          maxLength={200}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          value={text}
          onFocus={() => {
            setFocused(true);
            onReady?.();
          }}
          onBlur={() => setFocused(false)}
          onChange={(e) => setText(e.target.value)}
          className="min-h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted sm:px-2"
        />
        {showing && (
          // The end stays in view when a question is wider than the box.
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-end overflow-hidden text-lg text-muted sm:mx-2">
            <span className="min-w-full shrink-0 whitespace-pre">{typed}<span className="typing-caret" /></span>
          </span>
        )}
      </span>
      <button type="submit" className="min-h-12 shrink-0 rounded-[9px] bg-action px-5 font-semibold text-white hover:bg-action-dark">Ask</button>
    </form>
  );
}

/** The box on other pages: opens the Ask Prism page with the question. */
export function AskBoxLink({ suggestions }: { suggestions: string[] }) {
  const router = useRouter();
  return <AskBox suggestions={suggestions} onAsk={(q) => router.push(askHref(q))} onReady={() => router.prefetch("/ask/")} />;
}
