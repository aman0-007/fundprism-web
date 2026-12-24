import { PrismLoader } from "@/components/layout/Logo";
import type { Loaded } from "@/lib/data/client";

/** The layout that is on its way, so the page keeps its shape when it arrives. */
export interface Shape {
  /** A card of text above everything else. */
  text?: boolean;
  /** Number tiles in the first row. */
  stats?: number;
  /** One entry per card: "wide" fills the row, "half" shares it. */
  cards: ("wide" | "half")[];
}

interface Props {
  files: Exclude<Loaded<unknown>, { status: "ready" }>;
  what: string;
  tall?: boolean;
  shape?: Shape;
}

/** Shown while files load, and with a way to try again when they did not. */
export function Loading({ files, what, tall = true, shape }: Props) {
  if (files.status === "loading" && shape) return <Skeleton what={what} shape={shape} />;
  return (
    <div role="status" className={`flex items-center justify-center text-center text-muted ${tall ? "min-h-[60vh]" : "min-h-48"}`}>
      {files.status === "loading" ? (
        <p className="grid justify-items-center gap-3"><PrismLoader className="h-12 w-auto" />Loading {what}</p>
      ) : (
        <p>
          We could not load {what}. Check your connection, then{" "}
          <button type="button" onClick={files.retry} className="font-semibold text-brand underline underline-offset-4">try again</button>.
        </p>
      )}
    </div>
  );
}

const Bar = ({ className }: { className: string }) => <span className={`skeleton block ${className}`} />;

export function Skeleton({ what, shape: { text, stats = 0, cards } }: { what: string; shape: Shape }) {
  return (
    <div role="status">
      <p className="sr-only">Loading {what}</p>
      <div aria-hidden="true" className="grid min-w-0 content-start gap-5 xl:grid-cols-2">
        {text && <div className="card space-y-4 p-5 sm:p-6 xl:col-span-2"><Bar className="h-5 w-40" />{[0, 1, 2, 3].map((i) => <Bar key={i} className="h-3.5 max-w-[90%]" />)}</div>}
        {stats > 0 && (
          <div className={`grid grid-cols-2 gap-3 xl:col-span-2 ${stats === 5 ? "sm:grid-cols-3 xl:grid-cols-5" : "sm:gap-5 xl:grid-cols-4"}`}>
            {Array.from({ length: stats }, (_, i) => <div key={i} className="card space-y-3 px-4 py-4 sm:px-5"><Bar className="h-3.5 w-20" /><Bar className="h-7 w-24" /><Bar className="h-3.5 w-28 max-w-full" /></div>)}
          </div>
        )}
        {cards.map((size, i) => (
          <div key={i} className={`card flex min-w-0 flex-col p-5 sm:p-6 ${size === "wide" ? "xl:col-span-2" : ""}`}>
            <Bar className="h-5 w-56 max-w-[70%]" />
            <Bar className="mt-3 h-3.5 w-96 max-w-[90%]" />
            <div className="grid h-[24rem] place-items-center"><PrismLoader /></div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-3"><Bar className="h-3.5 w-48 max-w-[55%]" /><Bar className="h-9 w-24" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
