"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Plus, Search, X } from "lucide-react";
import type { WeaponSummary } from "@/lib/data/types";
import { createSearcher } from "@/lib/data/search";
import { COMPARE_MAX, useCompare } from "@/lib/compare-store";
import { ENTITY_LABELS, STATUS_LABELS, VERIFICATION_LABELS, formatPeriod } from "@/lib/format";
import { WeaponImage } from "@/components/weapons/WeaponImage";
import { Flag } from "@/components/ui/Flag";
import { VerificationBadge } from "@/components/ui/Badges";
import type { CategoryLite } from "@/components/weapons/WeaponCard";
import { cn } from "@/lib/utils";

interface Props {
  weapons: WeaponSummary[];
  categories: (CategoryLite & { slug: string })[];
  suggestions: [string, string][];
}

export function CompareClient(props: Props) {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-smoke">Loading comparison…</div>}>
      <CompareInner {...props} />
    </Suspense>
  );
}

type Cell = { text: string | null; node?: React.ReactNode; disputed?: string | null };
type Row = { key: string; label: string; cell: (w: WeaponSummary) => Cell };

function disputedFor(w: WeaponSummary, field: string) {
  const key = Object.keys(w.disputed).find((k) => k.toLowerCase().startsWith(field));
  return key ? w.disputed[key] : null;
}

function CompareInner({ weapons, categories, suggestions }: Props) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const tray = useCompare();
  const bySlug = useMemo(() => new Map(weapons.map((w) => [w.slug, w])), [weapons]);
  const cats = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const fromUrl = (sp.get("w") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s, i, a) => s && bySlug.has(s) && a.indexOf(s) === i)
    .slice(0, COMPARE_MAX);
  const triedFallback = useRef(false);
  const [diffOnly, setDiffOnly] = useState(false);

  // If the URL names no records, fall back to the saved compare tray once.
  useEffect(() => {
    if (triedFallback.current) return;
    triedFallback.current = true;
    if (fromUrl.length === 0 && tray.items.length > 0) {
      const valid = tray.items.filter((s) => bySlug.has(s));
      if (valid.length) router.replace(`${pathname}?w=${valid.join(",")}`, { scroll: false });
    }
  }, [fromUrl.length, tray.items, bySlug, router, pathname]);

  const selected = fromUrl.map((s) => bySlug.get(s)!);
  const setSelected = (slugs: string[]) => {
    tray.set(slugs);
    router.replace(slugs.length ? `${pathname}?w=${slugs.join(",")}` : pathname, { scroll: false });
  };
  const add = (slug: string) => !fromUrl.includes(slug) && fromUrl.length < COMPARE_MAX && setSelected([...fromUrl, slug]);
  const remove = (slug: string) => setSelected(fromUrl.filter((s) => s !== slug));

  const rows: Row[] = [
    { key: "type", label: "Record type", cell: (w) => ({ text: ENTITY_LABELS[w.entityType] }) },
    {
      key: "category",
      label: "Category",
      cell: (w) => ({
        text: [w.categoryName, ...w.secondaryCategoryIds.map((id) => cats.get(id)?.name)].filter(Boolean).join(" · "),
      }),
    },
    { key: "classification", label: "Classification", cell: (w) => ({ text: w.classification }) },
    {
      key: "country",
      label: "Country of origin",
      cell: (w) => ({
        text: w.countryNames.join(", ") || null,
        node: w.countryIds.length ? (
          <span className="flex flex-col gap-1">
            {w.countryIds.map((id, i) => (
              <span key={id} className="inline-flex items-center gap-2">
                <Flag id={id} /> {w.countryNames[i]}
              </span>
            ))}
            {w.historicalOrigin && <span className="text-xs text-smoke">Originated in the {w.historicalOrigin}</span>}
          </span>
        ) : undefined,
        disputed: disputedFor(w, "country"),
      }),
    },
    { key: "manufacturer", label: "Manufacturer", cell: (w) => ({ text: w.manufacturerNames.join(", ") || null, disputed: disputedFor(w, "manufacturer") }) },
    { key: "cartridge", label: "Cartridge", cell: (w) => ({ text: w.domain === "missiles" ? "Not applicable" : w.cartridge }) },
    { key: "development", label: "Development period", cell: (w) => ({ text: formatPeriod({ start: w.developmentStart, end: w.developmentEnd }) }) },
    { key: "year", label: "Introduced", cell: (w) => ({ text: w.introductionYear ? String(w.introductionYear) : null, disputed: disputedFor(w, "year") ?? disputedFor(w, "introduction") }) },
    { key: "status", label: "Status", cell: (w) => ({ text: w.status ? STATUS_LABELS[w.status] : null, disputed: disputedFor(w, "status") }) },
    { key: "context", label: "Historical context", cell: (w) => ({ text: w.context || null }) },
    { key: "model", label: "3D model", cell: (w) => ({ text: w.hasModel ? "Licensed model available" : "Not available" }) },
    {
      key: "verification",
      label: "Verification",
      cell: (w) => ({ text: VERIFICATION_LABELS[w.verification], node: <VerificationBadge status={w.verification} /> }),
    },
    { key: "sources", label: "Sources cited", cell: (w) => ({ text: String(w.sourceCount) }) },
  ];

  const differs = (r: Row) => new Set(selected.map((w) => r.cell(w).text ?? "∅")).size > 1;
  const visibleRows = diffOnly && selected.length > 1 ? rows.filter(differs) : rows;
  const validSuggestions = suggestions.filter(([a, b]) => bySlug.has(a) && bySlug.has(b));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Picker weapons={weapons} exclude={fromUrl} disabled={fromUrl.length >= COMPARE_MAX} onPick={add} />
        <span className="text-sm text-ash">
          <span className="text-base font-bold text-bone">{selected.length}</span> / {COMPARE_MAX} selected
        </span>
        {selected.length > 1 && (
          <label className="ml-auto flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#1c1c1c] ring-1 ring-white/18 px-4 text-sm font-medium text-white hover:bg-[#2a2a2a]">
            <input type="checkbox" checked={diffOnly} onChange={(e) => setDiffOnly(e.target.checked)} className="size-4 accent-[#eeff00]" />
            Show differences only
          </label>
        )}
        {selected.length > 0 && (
          <button type="button" onClick={() => setSelected([])} className="min-h-11 px-2 text-sm text-smoke underline-offset-4 hover:text-bone hover:underline">
            Clear all
          </button>
        )}
      </div>

      {selected.length < 2 && (
        <div className="well surface-light mt-8 p-8 text-center sm:p-16">
          <p className="display-md text-ink">{selected.length === 0 ? "Pick two to four records to compare" : "Add at least one more record"}</p>
          <p className="mx-auto mt-3 max-w-lg text-[0.9375rem] text-ink-soft">
            Use the search above, or the <span className="font-bold text-ink">+</span> button on any card in the archive. Only publicly documented, non-operational facts are compared, and missing values are never filled in.
          </p>
          {validSuggestions.length > 0 && (
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {validSuggestions.map(([a, b]) => (
                <button
                  key={`${a}-${b}`}
                  type="button"
                  onClick={() => setSelected([a, b])}
                  className="pill h-11 bg-ink px-5 text-sm text-white transition-colors hover:bg-black"
                >
                  {bySlug.get(a)!.name} <span className="text-signal">vs</span> {bySlug.get(b)!.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {selected.length > 0 && (
        <>
          {/* Desktop table */}
          <div data-lenis-prevent className="mt-8 hidden overflow-x-auto rounded-md bg-[#121212] md:block">
            <table className="w-full min-w-[720px] table-fixed border-collapse text-sm">
              <caption className="sr-only">Side-by-side comparison of {selected.map((w) => w.name).join(", ")}</caption>
              <thead>
                <tr>
                  <th scope="col" className="sticky left-0 z-10 w-44 bg-[#121212] p-5 text-left align-bottom text-sm font-medium text-smoke">
                    Record
                  </th>
                  {selected.map((w) => (
                    <th key={w.id} scope="col" className="min-w-[220px] bg-[#121212] p-3 pt-4 text-left align-top font-normal">
                      <div className="relative">
                        <button type="button" onClick={() => remove(w.slug)} className="absolute right-2 top-2 z-10 grid size-9 place-items-center rounded-full bg-black text-white ring-1 ring-white/20 hover:bg-[#2a2a2a]" aria-label={`Remove ${w.name}`}>
                          <X className="size-3.5" />
                        </button>
                        <div className="well surface-light relative aspect-[4/3]">
                          <WeaponImage image={w.image} icon={cats.get(w.categoryId)?.icon ?? "cruise"} surface="well" sizes="300px" className="absolute inset-0" />
                        </div>
                        <Link href={`/weapons/${w.slug}`} className="mt-3 block px-1 text-base font-bold tracking-[-0.03em] text-white hover:underline">
                          {w.name}
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((r) => {
                  const diff = selected.length > 1 && differs(r);
                  return (
                    <tr key={r.key} className="border-t border-white/10">
                      <th scope="row" className="sticky left-0 z-10 bg-[#121212] p-5 text-left align-top text-sm font-medium text-smoke">
                        <span className="flex items-center gap-2">
                          {r.label}
                          {diff && <span className="size-1.5 rounded-full bg-signal" title="Values differ" aria-label="Values differ" />}
                        </span>
                      </th>
                      {selected.map((w) => (
                        <td key={w.id} className={cn("p-4 align-top text-[0.9375rem]", diff ? "bg-signal/[0.06]" : "")}>
                          <CellView cell={r.cell(w)} />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards */}
          <div className="mt-8 space-y-4 md:hidden">
            {selected.map((w) => (
              <section key={w.id} className="overflow-hidden rounded-md bg-graphite" aria-label={w.name}>
                <div className="flex items-center gap-3 border-b border-white/10 p-3">
                  <div className="well surface-light relative size-16 shrink-0 rounded-[0.75rem]">
                    <WeaponImage image={w.image} icon={cats.get(w.categoryId)?.icon ?? "cruise"} surface="well" sizes="64px" className="absolute inset-0" />
                  </div>
                  <Link href={`/weapons/${w.slug}`} className="flex-1 text-base font-bold tracking-[-0.03em] text-white">
                    {w.name}
                  </Link>
                  <button type="button" onClick={() => remove(w.slug)} className="pill pill-dark size-11 justify-center p-0" aria-label={`Remove ${w.name}`}>
                    <X className="size-4" />
                  </button>
                </div>
                <dl className="divide-y divide-white/10">
                  {visibleRows.map((r) => (
                    <div key={r.key} className="grid grid-cols-[8rem_1fr] gap-3 px-4 py-3 text-sm">
                      <dt className="pt-0.5 text-sm font-medium text-smoke">{r.label}</dt>
                      <dd>
                        <CellView cell={r.cell(w)} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>

          <p className="mt-4 px-1 text-sm text-smoke">
            “Not documented” means no reliable public source was found for that field; it is never estimated. Performance figures (range, accuracy, payload and the like) are deliberately excluded from the archive.
          </p>
        </>
      )}
    </div>
  );
}

function CellView({ cell }: { cell: Cell }) {
  return (
    <div>
      {cell.text == null ? <span className="text-smoke">Not documented</span> : (cell.node ?? <span className="text-bone">{cell.text}</span>)}
      {cell.disputed && (
        <span className="mt-1.5 flex items-start gap-1.5 text-xs leading-snug text-amber">
          <AlertTriangle className="mt-px size-3 shrink-0" aria-hidden />
          <span>
            <span className="font-semibold">Disputed:</span> {cell.disputed}
          </span>
        </span>
      )}
    </div>
  );
}

function Picker({ weapons, exclude, disabled, onPick }: { weapons: WeaponSummary[]; exclude: string[]; disabled: boolean; onPick: (slug: string) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const searcher = useMemo(() => createSearcher(weapons), [weapons]);
  const byId = useMemo(() => new Map(weapons.map((w) => [w.id, w])), [weapons]);
  const box = useRef<HTMLDivElement>(null);
  const results = useMemo(() => {
    const list = q.trim() ? searcher.search(q).map((h) => byId.get(h.id)!) : weapons.slice().sort((a, b) => a.name.localeCompare(b.name));
    return list.filter((w) => !exclude.includes(w.slug)).slice(0, 8);
  }, [q, searcher, byId, weapons, exclude]);

  useEffect(() => {
    const close = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pick = (w: WeaponSummary | undefined) => {
    if (!w) return;
    onPick(w.slug);
    setQ("");
    setOpen(false);
  };

  return (
    <div ref={box} className="relative w-full max-w-md">
      <label className="relative flex items-center">
        <span className="sr-only">Add a record to compare</span>
        {disabled ? <X className="pointer-events-none absolute left-4 size-4 text-smoke" aria-hidden /> : <Plus className="pointer-events-none absolute left-4 size-4 text-signal" aria-hidden />}
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="compare-picker"
          aria-label="Add a record to compare"
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `pick-${results[active].id}` : undefined}
          disabled={disabled}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(results[active]);
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder={disabled ? `Maximum of ${COMPARE_MAX} records` : "Add a record — search by name or alias"}
          className="h-12 w-full rounded-full bg-white/[0.07] pl-10 pr-10 text-base text-bone ring-1 ring-white/10 placeholder:text-smoke focus:bg-white/10 focus:outline-none focus-visible:outline-2 focus-visible:outline-signal disabled:opacity-60 sm:text-sm"
        />
        <Search className="pointer-events-none absolute right-4 size-4 text-smoke" aria-hidden />
      </label>
      {open && !disabled && (
        <ul id="compare-picker" role="listbox" data-lenis-prevent className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-md bg-[#161616]/95 p-1.5 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl">
          {results.length === 0 && <li className="px-3 py-3 text-sm text-smoke">No matching records</li>}
          {results.map((w, i) => (
            <li
              key={w.id}
              id={`pick-${w.id}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(w)}
              onMouseMove={() => setActive(i)}
              className={cn("flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-full px-4 text-sm", i === active ? "bg-signal text-black" : "text-ash")}
            >
              <span className="truncate">{w.name}</span>
              <span className={cn("shrink-0 text-xs", i === active ? "text-black/60" : "text-smoke")}>{w.categoryName}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
