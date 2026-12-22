import type { Loaded } from "@/lib/data/client";

/** Shown while files load, and with a way to try again when they did not. */
export function Loading({ files, what, tall = true }: { files: Exclude<Loaded<unknown>, { status: "ready" }>; what: string; tall?: boolean }) {
  return (
    <div role="status" className={`flex items-center justify-center text-center text-muted ${tall ? "min-h-[60vh]" : "min-h-48"}`}>
      {files.status === "loading" ? (
        <p>Loading {what}</p>
      ) : (
        <p>
          We could not load {what}. Check your connection, then{" "}
          <button type="button" onClick={files.retry} className="font-semibold text-brand underline underline-offset-4">try again</button>.
        </p>
      )}
    </div>
  );
}
