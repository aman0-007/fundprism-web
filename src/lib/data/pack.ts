/**
 * Many charts in a file share the same dates. Packing stores each long list of
 * text once and puts a reference where it was used, which halves the files.
 */
interface Packed {
  lists: string[][];
  data: unknown;
}
const MARK = "$list";
const WORTH_SHARING = 12;

export function pack(value: unknown): Packed {
  const lists: string[][] = [];
  const known = new Map<string, number>();
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) {
      if (v.length < WORTH_SHARING || typeof v[0] !== "string") return v.map(walk);
      const key = v.join("|");
      if (!known.has(key)) known.set(key, lists.push(v as string[]) - 1);
      return { [MARK]: known.get(key) };
    }
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  const data = walk(value);
  return { lists, data };
}

export function unpack<T>({ lists, data }: Packed): T {
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return typeof v[0] === "number" ? v : v.map(walk);
    if (v && typeof v === "object") return MARK in v ? lists[(v as Record<string, number>)[MARK]] : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(data) as T;
}
