"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Flag } from "./Flag";
import { ArrowDot } from "./Stage";
import { WeaponImage } from "@/components/weapons/WeaponImage";
import { normalizeText } from "@/lib/data/search";
import { cn } from "@/lib/utils";

export interface IndexEntry {
  id: string;
  href: string;
  name: string;
  /** Extra searchable text (aliases, region, country…). */
  keywords: string;
  group: string;
  flag: string;
  meta: string;
  count: number;
  breakdown?: { firearms: number; missiles: number };
  blurb?: string;
  /** Photo of one of the entry's own records, chosen from the data */
  image?: { url: string; width: number; height: number; alt: string; backdrop: "plain" | "scene" } | null;
  icon?: string;
}

/** Client-side searchable, sortable, grouped index used by Countries and Manufacturers. */
export function FilterableIndex({ entries, noun, placeholder, groupLabel }: { entries: IndexEntry[]; noun: string; placeholder: string; groupLabel: string }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"count" | "name">("count");
  const [grouped, setGrouped] = useState(false);

  const list = useMemo(() => {
    const nq = normalizeText(q);
    const filtered = nq ? entries.filter((e) => normalizeText(`${e.name} ${e.keywords} ${e.group}`).includes(nq)) : entries;
    return [...filtered].sort((a, b) => (sort === "count" ? b.count - a.count : 0) || a.name.localeCompare(b.name));
  }, [entries, q, sort]);

  const groups = useMemo(() => {
    if (!grouped) return [{ name: "", items: list }];
    const m = new Map<string, IndexEntry[]>();
    for (const e of list) m.set(e.group, [...(m.get(e.group) ?? []), e]);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([name, items]) => ({ name, items }));
  }, [list, grouped]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1.5 rounded-[1.75rem] bg-[#1a1a1a]/85 p-1.5 ring-1 ring-white/10 sm:rounded-full">
        <label className="relative flex min-w-0 flex-1 basis-64 items-center">
          <span className="sr-only">Search {noun}s</span>
          <Search className="pointer-events-none absolute left-4 size-4 text-smoke" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder.replace(/…$/, "")}
            className="h-11 w-full rounded-full bg-white/[0.06] pl-10 pr-3 text-base text-bone placeholder:text-smoke focus:bg-white/10 focus:outline-none focus-visible:outline-2 focus-visible:outline-signal sm:text-sm"
          />
        </label>
        <div className="flex h-11 gap-0.5 rounded-full bg-white/[0.06] p-0.5 text-sm" role="group" aria-label="Sort">
          {(["count", "name"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={sort === s} onClick={() => setSort(s)} className={cn("rounded-full px-4 font-medium transition-colors", sort === s ? "bg-white text-black" : "text-ash hover:text-white")}>
              {s === "count" ? "Most records" : "A–Z"}
            </button>
          ))}
        </div>
        <button type="button" aria-pressed={grouped} onClick={() => setGrouped((g) => !g)} className={cn("pill h-11 px-4 text-sm transition-colors", grouped ? "pill-volt" : "bg-white/[0.06] text-ash hover:text-white")}>
          Group by {groupLabel}
        </button>
      </div>
      <p className="mt-5 px-1 text-sm text-ash" aria-live="polite">
        <span className="text-base font-bold text-bone">{list.length}</span> {list.length === 1 ? noun : `${noun}s`}
      </p>

      {list.length === 0 && <p className="mt-10 text-center text-ash">No {noun}s match “{q}”.</p>}

      {groups.map((g) => (
        <section key={g.name || "all"} className="mt-6" aria-label={g.name || undefined}>
          {g.name && <h2 className="mb-4 mt-10 display-md text-white">{g.name}</h2>}
          <ul className="grid gap-x-[var(--gutter)] gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((e) => (
              <li key={e.id}>
                <Link href={e.href} className="group block rounded-md">
                  <div className="well surface-light relative aspect-[4/3]">
                    <WeaponImage
                      image={e.image ?? null}
                      icon={e.icon ?? ""}
                      surface="well"
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="absolute inset-0"
                      imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.045]"
                    />
                    <span className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-white py-1 pl-1.5 pr-2.5 text-xs font-semibold text-ink shadow-sm">
                      <Flag id={e.flag} className="ring-black/10" />
                      {e.count} {e.count === 1 ? "record" : "records"}
                    </span>
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3 px-1">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold tracking-[-0.03em] text-white">{e.name}</h3>
                      <p className="mt-0.5 truncate text-sm text-smoke">{e.meta}</p>
                      {e.breakdown && (
                        <p className="mt-0.5 text-xs text-smoke">
                          {e.breakdown.firearms} firearms · {e.breakdown.missiles} missiles
                        </p>
                      )}
                    </div>
                    <ArrowDot />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
