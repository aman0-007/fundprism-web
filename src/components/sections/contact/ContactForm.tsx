"use client";

import { useState } from "react";
import { FundPicker } from "@/components/search/FundPicker";
import { Segmented } from "@/components/ui/Segmented";
import { fundHref } from "@/config/navigation";
import { REPO_URL, absolute } from "@/config/site";

const TOPICS = [
  { id: "figure", name: "Wrong figure" },
  { id: "broken", name: "Not working" },
  { id: "idea", name: "Question" },
] as const;
type Topic = (typeof TOPICS)[number]["id"];

const ASK: Record<Topic, { label: string; hint: string }> = {
  figure: { label: "Which figure, and what did you expect?", hint: "For example: the 3-year return shows 12%, but the factsheet says 14%." },
  broken: { label: "What happened?", hint: "Say what you selected and what you saw. The phone or browser you use helps too." },
  idea: { label: "What would you like to ask or suggest?", hint: "Questions about which fund to buy cannot be answered here." },
};

/** Longer text would make the address too long for some browsers. */
const LONGEST = 1200;

/** Opens GitHub with the message filled in. Nothing is sent from this page. */
function issueUrl(topic: Topic, page: string, text: string) {
  const title = `${TOPICS.find((t) => t.id === topic)!.name}: ${text.trim().split("\n")[0].slice(0, 70)}`;
  const fields: Record<string, string> = topic === "idea" ? { title, body: text.trim() } : { template: "problem.yml", title, page, problem: text.trim() };
  return `${REPO_URL}/issues/new?${new URLSearchParams(fields)}`;
}

export function ContactForm({ funds }: { funds: { id: string; name: string }[] }) {
  const [topic, setTopic] = useState<Topic>("figure");
  const [fund, setFund] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [copied, setCopied] = useState<"no" | "yes" | "failed">("no");
  const page = topic !== "idea" && fund ? absolute(fundHref(fund, "overview")) : "";
  const ready = text.trim().length > 0;
  const { label, hint } = ASK[topic];

  async function copy() {
    try {
      await navigator.clipboard.writeText([page, text.trim()].filter(Boolean).join("\n\n"));
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
    setTimeout(() => setCopied("no"), 4000);
  }

  return (
    <div className="card p-5 sm:p-7">
      <h2 className="text-xl">Write your message</h2>
      <div className="mt-4"><Segmented label="What is it about?" options={TOPICS} value={topic} onChange={setTopic} /></div>
      {topic !== "idea" && (
        <div className="mt-5"><FundPicker label="Fund, if it is about one" name={funds.find((f) => f.id === fund)?.name ?? null} current={fund} onPick={setFund} /></div>
      )}
      <label className="mt-5 block text-sm font-medium">
        {label}
        <textarea
          rows={5}
          maxLength={LONGEST}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-describedby="message-hint"
          className="mt-1 block w-full rounded-card border border-field bg-paper px-3 py-2.5 text-base font-normal"
        />
      </label>
      <p id="message-hint" className="mt-1.5 text-sm text-muted">{hint}</p>

      <div className="mt-5 flex flex-wrap gap-3">
        {ready
          ? <a href={issueUrl(topic, page, text)} target="_blank" rel="noopener noreferrer" className="rounded-card bg-action px-5 py-3 font-semibold text-white hover:bg-action-dark">Continue on GitHub</a>
          : <button type="button" disabled className="cursor-not-allowed rounded-card bg-action px-5 py-3 font-semibold text-white opacity-45">Continue on GitHub</button>}
        <button type="button" disabled={!ready} onClick={copy} className="rounded-card border border-field px-5 py-3 font-semibold enabled:hover:border-brand enabled:hover:text-brand disabled:cursor-not-allowed disabled:opacity-45">
          {copied === "yes" ? "Message copied" : "Copy message"}
        </button>
      </div>
      <p className="mt-4 max-w-prose text-sm text-muted" aria-live="polite">
        {copied === "failed"
          ? "Copying is blocked here. Select the text and copy it instead."
          : "GitHub opens in a new tab with your message filled in, and you send it from there. You need a free GitHub account. Messages are public, so leave out folio numbers, PAN, phone numbers and other private details."}
      </p>
    </div>
  );
}
