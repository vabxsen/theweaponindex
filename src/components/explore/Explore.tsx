"use client";

import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Dialog, VisuallyHidden } from "radix-ui";
import { ArrowDownWideNarrow, Box, Check, LayoutGrid, List, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import type { Domain, EntityType, EraId, VerificationStatus, WeaponSummary } from "@/lib/data/types";
import { createSearcher } from "@/lib/data/search";
import {
  DEFAULT_STATE,
  SORT_LABELS,
  activeFilterCount,
  parseState,
  runExplore,
  serializeState,
  type ExplorePreset,
  type ExploreResult,
  type ExploreState,
  type SortKey,
  type StatusFilter,
} from "@/lib/explore";
import { ENTITY_LABELS, ERA_LABELS, STATUS_LABELS, VERIFICATION_LABELS } from "@/lib/format";
import { WeaponCard, type CategoryLite } from "@/components/weapons/WeaponCard";
import { Flag } from "@/components/ui/Flag";
import { cn } from "@/lib/utils";

export interface ExploreCategory extends CategoryLite {
  slug: string;
  domain: Domain;
  order: number;
}

interface Props {
  weapons: WeaponSummary[];
  categories: ExploreCategory[];
  countries: { id: string; name: string }[];
  manufacturers: { id: string; name: string }[];
  preset?: ExplorePreset;
  /** Scroll target id used when filters change on small screens. */
  anchorId?: string;
}

const PAGE = 24;

export function Explore(props: Props) {
  return (
    <Suspense fallback={<ExploreView {...props} state={{ ...DEFAULT_STATE, domain: props.preset?.domain ?? null, cat: props.preset?.categoryId ? [props.preset.categoryId] : [] }} setState={() => {}} />}>
      <ExploreWithUrl {...props} />
    </Suspense>
  );
}

function ExploreWithUrl(props: Props) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const preset = props.preset;
  const [state, setLocal] = useState<ExploreState>(() => parseState(sp, preset));
  const lastWritten = useRef<string>(serializeState(state, preset));

  // Back/forward navigation: re-read state when the URL changes underneath us.
  useEffect(() => {
    const qs = sp.toString();
    if (qs !== lastWritten.current) {
      lastWritten.current = qs;
      setLocal(parseState(sp, preset));
    }
  }, [sp, preset]);

  // Write state to the URL (debounced so typing in the search box doesn't spam history).
  useEffect(() => {
    const qs = serializeState(state, preset);
    if (qs === lastWritten.current) return;
    const t = setTimeout(() => {
      lastWritten.current = qs;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 220);
    return () => clearTimeout(t);
  }, [state, preset, pathname, router]);

  return <ExploreView {...props} state={state} setState={setLocal} />;
}

type SetState = (fn: (s: ExploreState) => ExploreState) => void;

function ExploreView({ weapons, categories, countries, manufacturers, preset = {}, state, setState }: Props & { state: ExploreState; setState: SetState }) {
  const searcher = useMemo(() => createSearcher(weapons), [weapons]);
  const catOrder = useMemo(() => new Map(categories.map((c) => [c.id, c.order])), [categories]);
  const catById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const deferred = useDeferredValue(state);
  const result = useMemo(() => runExplore(weapons, deferred, searcher, catOrder), [weapons, deferred, searcher, catOrder]);
  const [drawer, setDrawer] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const filterCount = activeFilterCount(state, preset);

  // Page size resets whenever the result set changes (derived, not synced in an effect).
  const resultKey = serializeState({ ...deferred, view: "grid" }, preset);
  const [paging, setPaging] = useState({ key: resultKey, count: PAGE });
  const visible = paging.key === resultKey ? paging.count : PAGE;
  const showMore = useCallback(() => setPaging((p) => ({ key: resultKey, count: (p.key === resultKey ? p.count : PAGE) + PAGE })), [resultKey]);

  // Infinite scroll: reveal the next page as the sentinel approaches the viewport.
  const hasMore = visible < result.items.length;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasMore) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && showMore(), { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, visible, showMore]);

  const set = useCallback(<K extends keyof ExploreState>(key: K, value: ExploreState[K]) => setState((s) => ({ ...s, [key]: value })), [setState]);
  const toggle = useCallback(
    (key: "cat" | "country" | "mfr" | "era" | "status" | "ver" | "type", value: string) =>
      setState((s) => {
        const list = s[key] as string[];
        return { ...s, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
      }),
    [setState],
  );
  const clearAll = () =>
    setState((s) => ({ ...DEFAULT_STATE, q: s.q, sort: s.sort, view: s.view, domain: preset.domain ?? null, cat: preset.categoryId ? [preset.categoryId] : [] }));

  const panel = (
    <FilterPanel
      state={state}
      counts={result.counts}
      preset={preset}
      categories={categories}
      countries={countries}
      manufacturers={manufacturers}
      onToggle={toggle}
      onSet={set}
    />
  );

  const chips = activeChips(state, preset, catById, countries, manufacturers);

  return (
    <div>
      <div className="min-w-0">
        {/* Toolbar */}
        <div className="sticky top-[72px] z-20 rounded-[1.75rem] bg-[#1a1a1a]/85 p-1.5 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)] ring-1 ring-white/10 backdrop-blur-xl sm:rounded-full">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative flex min-w-0 flex-1 basis-60 items-center">
              <span className="sr-only">Search records</span>
              <Search className="pointer-events-none absolute left-4 size-4 text-smoke" aria-hidden />
              <input
                type="search"
                value={state.q}
                onChange={(e) => set("q", e.target.value)}
                placeholder="Search name, alias, maker, country… (e.g. ak47)"
                aria-label="Search records"
                className="h-11 w-full rounded-full bg-white/[0.06] pl-10 pr-11 text-base text-bone placeholder:text-smoke focus:bg-white/10 focus:outline-none focus-visible:outline-2 focus-visible:outline-signal sm:text-sm"
              />
              {state.q && (
                <button type="button" onClick={() => set("q", "")} className="absolute right-1 grid size-9 place-items-center rounded-full text-smoke hover:bg-white/10 hover:text-bone" aria-label="Clear search">
                  <X className="size-3.5" />
                </button>
              )}
            </label>
            <button
              type="button"
              onClick={() => setDrawer(true)}
              className="pill pill-volt h-11 px-4 text-sm"
            >
              <SlidersHorizontal className="size-4" aria-hidden /> Filters
              {filterCount > 0 && <span className="grid size-5 place-items-center rounded-full border-[1.5px] border-black text-xs font-bold">{filterCount}</span>}
            </button>
            <label className="relative flex h-11 items-center gap-2 rounded-full bg-white/[0.06] pl-4 pr-1 text-base text-ash hover:bg-white/10 sm:text-sm">
              <ArrowDownWideNarrow className="size-4 shrink-0" aria-hidden />
              <span className="sr-only">Sort by</span>
              <select
                value={state.sort}
                onChange={(e) => set("sort", e.target.value as SortKey)}
                className="h-full cursor-pointer appearance-none bg-transparent pr-7 font-medium text-bone focus:outline-none [&>option]:bg-carbon"
              >
                {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                  <option key={k} value={k}>
                    {SORT_LABELS[k]}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3.5 text-[0.6875rem] text-smoke" aria-hidden>
                ▼
              </span>
            </label>
            <div className="flex h-11 gap-0.5 rounded-full bg-white/[0.06] p-0.5" role="group" aria-label="Layout">
              {(["grid", "list"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={state.view === v}
                  aria-label={v === "grid" ? "Grid view" : "List view"}
                  onClick={() => set("view", v)}
                  className={cn("grid w-10 place-items-center rounded-full transition-colors", state.view === v ? "bg-white text-black" : "text-smoke hover:text-bone")}
                >
                  {v === "grid" ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary + chips */}
        <div className="mt-5 flex flex-wrap items-center gap-2 px-1">
          <h2 className="sr-only">Records</h2>
          <p className="mr-2 text-sm text-ash" aria-live="polite">
            <span className="text-base font-bold text-bone">{result.items.length}</span> {result.items.length === 1 ? "record" : "records"}
            {state.q.trim() && (
              <>
                {" "}
                for “<span className="text-bone">{state.q.trim()}</span>”
              </>
            )}
          </p>
          <AnimatePresence initial={false}>
            {chips.map((c) => (
              <motion.button
                key={c.key}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                type="button"
                onClick={() => setState(c.remove)}
                className="flex min-h-8 items-center gap-1.5 rounded-full bg-white/10 py-1 pl-3 pr-2 text-xs font-medium text-bone hover:bg-white/20"
                aria-label={`Remove filter ${c.label}`}
              >
                {c.label}
                <X className="size-3 text-smoke" aria-hidden />
              </motion.button>
            ))}
          </AnimatePresence>
          {filterCount > 0 && (
            <button type="button" onClick={clearAll} className="flex items-center gap-1 text-xs text-smoke underline-offset-4 hover:text-bone hover:underline">
              <RotateCcw className="size-3" aria-hidden /> Clear filters
            </button>
          )}
        </div>

        {/* Results */}
        {result.items.length === 0 ? (
          <div className="well surface-light mt-6 px-6 py-20 text-center">
            <Search className="mx-auto size-8 text-ink/40" aria-hidden />
            <p className="mt-4 display-md text-ink">No records match</p>
            <p className="mx-auto mt-3 max-w-md text-sm text-ink-soft">
              Try a different spelling or remove a filter. The archive only contains records that could be sourced. If a weapon is missing, it has not been added yet.
            </p>
            {(filterCount > 0 || state.q) && (
              <button type="button" onClick={() => setState((s) => ({ ...s, ...DEFAULT_STATE, view: s.view, domain: preset.domain ?? null, cat: preset.categoryId ? [preset.categoryId] : [] }))} className="pill mt-6 h-11 border-[1.5px] border-ink px-5 text-sm text-ink hover:bg-ink hover:text-white">
                Reset search and filters
              </button>
            )}
          </div>
        ) : state.view === "grid" ? (
          <ul className="mt-4 grid gap-x-[var(--gutter)] gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.slice(0, visible).map((w, i) => (
              <li key={w.id} className="animate-[fade-up_0.5s_var(--ease-out-expo)_both]" style={{ animationDelay: `${(i % PAGE) * 25}ms` }}>
                <WeaponCard weapon={w} category={catById.get(w.categoryId)!} index={i + 1} priority={i < 4} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-4 space-y-[var(--gutter)]">
            {result.items.slice(0, visible).map((w, i) => (
              <li key={w.id}>
                <WeaponCard weapon={w} category={catById.get(w.categoryId)!} index={i + 1} variant="list" />
              </li>
            ))}
          </ul>
        )}

        {hasMore && (
          <div ref={sentinel} className="mt-10 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={showMore}
              className="pill pill-volt h-11 px-6 text-sm"
            >
              Load more
            </button>
            <span className="text-xs text-smoke">
              Showing {Math.min(visible, result.items.length)} of {result.items.length}
            </span>
          </div>
        )}
      </div>

      {/* Mobile filter drawer */}
      <Dialog.Root open={drawer} onOpenChange={setDrawer}>
        <Dialog.Portal>
          <Dialog.Overlay className="dialog-overlay fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm" />
          <Dialog.Content data-lenis-prevent className="drawer-content fixed inset-y-2.5 right-2.5 z-[71] flex w-[min(400px,calc(100vw-20px))] flex-col overflow-hidden rounded-md bg-[#141414] ring-1 ring-white/10">
            <div className="flex items-center justify-between px-5 py-4">
              <Dialog.Title className="display-md text-bone">Filters</Dialog.Title>
              <VisuallyHidden.Root>
                <Dialog.Description>Narrow the archive by category, country, manufacturer, era and more.</Dialog.Description>
              </VisuallyHidden.Root>
              <Dialog.Close className="pill pill-glass size-11 justify-center p-0" aria-label="Close filters">
                <X className="size-4" />
              </Dialog.Close>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{panel}</div>
            <div className="flex gap-2 p-3">
              <button type="button" onClick={clearAll} className="pill pill-glass h-12 flex-1 justify-center text-sm">
                Clear
              </button>
              <Dialog.Close className="pill pill-volt h-12 flex-[2] justify-center text-sm">Show {result.items.length} records</Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

/* ── Filter panel ───────────────────────────────────────────── */

function FilterPanel({
  state,
  counts,
  preset,
  categories,
  countries,
  manufacturers,
  onToggle,
  onSet,
}: {
  state: ExploreState;
  counts: ExploreResult["counts"];
  preset: ExplorePreset;
  categories: ExploreCategory[];
  countries: { id: string; name: string }[];
  manufacturers: { id: string; name: string }[];
  onToggle: (key: "cat" | "country" | "mfr" | "era" | "status" | "ver" | "type", value: string) => void;
  onSet: <K extends keyof ExploreState>(key: K, value: ExploreState[K]) => void;
}) {
  const domainCats = categories.filter((c) => !state.domain || c.domain === state.domain);
  const eras: EraId[] = ["pre-1945", "1945-1969", "1970-1989", "1990-2009", "2010-present", "unknown"];
  const statuses: StatusFilter[] = (Object.keys(STATUS_LABELS) as StatusFilter[]).concat("unknown");
  const vers: VerificationStatus[] = ["verified", "partial", "needs-verification"];
  const types: EntityType[] = ["weapon", "variant", "family", "system"];
  const byCount = <T extends { id: string }>(list: T[], m: Map<string, number>, selected: string[]) =>
    [...list].filter((x) => (m.get(x.id) ?? 0) > 0 || selected.includes(x.id)).sort((a, b) => (m.get(b.id) ?? 0) - (m.get(a.id) ?? 0));

  return (
    <div className="space-y-7">
      {!preset.domain && !preset.categoryId && (
        <FilterGroup title="Domain">
          <div className="grid grid-cols-3 gap-1 rounded-full bg-white/[0.06] p-1">
            {([null, "firearms", "missiles"] as const).map((d) => (
              <button
                key={d ?? "all"}
                type="button"
                aria-pressed={state.domain === d}
                onClick={() => onSet("domain", d)}
                className={cn("min-h-9 rounded-full text-sm font-medium transition-colors", state.domain === d ? "bg-white text-black" : "text-smoke hover:text-bone")}
              >
                {d === null ? "All" : d === "firearms" ? "Firearms" : "Missiles"}
              </button>
            ))}
          </div>
        </FilterGroup>
      )}

      {!preset.categoryId && (
        <FilterGroup title="Category">
          {domainCats.map((c) => (
            <Option key={c.id} checked={state.cat.includes(c.id)} count={counts.cat.get(c.id) ?? 0} onChange={() => onToggle("cat", c.id)}>
              {c.name}
            </Option>
          ))}
        </FilterGroup>
      )}

      <FilterGroup title="Media">
        <Option checked={state.media === "3d"} count={counts.media.get("3d") ?? 0} onChange={() => onSet("media", state.media ? null : "3d")}>
          <Box className="size-3.5" aria-hidden /> Has licensed 3D model
        </Option>
      </FilterGroup>

      <SearchableGroup title="Country" items={byCount(countries, counts.country, state.country)} selected={state.country} counts={counts.country} onToggle={(id) => onToggle("country", id)} renderIcon={(id) => <Flag id={id} />} />

      <SearchableGroup title="Manufacturer" items={byCount(manufacturers, counts.mfr, state.mfr)} selected={state.mfr} counts={counts.mfr} onToggle={(id) => onToggle("mfr", id)} />

      <FilterGroup title="Era (introduced)">
        {eras.map((e) => (
          <Option key={e} checked={state.era.includes(e)} count={counts.era.get(e) ?? 0} onChange={() => onToggle("era", e)}>
            {ERA_LABELS[e]}
          </Option>
        ))}
      </FilterGroup>

      <FilterGroup title="Status">
        {statuses.map((s) => (
          <Option key={s} checked={state.status.includes(s)} count={counts.status.get(s) ?? 0} onChange={() => onToggle("status", s)}>
            {s === "unknown" ? "Not documented" : STATUS_LABELS[s]}
          </Option>
        ))}
      </FilterGroup>

      <FilterGroup title="Record type">
        {types.map((t) => (
          <Option key={t} checked={state.type.includes(t)} count={counts.type.get(t) ?? 0} onChange={() => onToggle("type", t)}>
            {ENTITY_LABELS[t]}
          </Option>
        ))}
      </FilterGroup>

      <FilterGroup title="Verification">
        {vers.map((v) => (
          <Option key={v} checked={state.ver.includes(v)} count={counts.ver.get(v) ?? 0} onChange={() => onToggle("ver", v)}>
            {VERIFICATION_LABELS[v]}
          </Option>
        ))}
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-bone">{title}</legend>
      <div className="space-y-0.5">{children}</div>
    </fieldset>
  );
}

function Option({ checked, count, onChange, children }: { checked: boolean; count: number; onChange: () => void; children: React.ReactNode }) {
  const disabled = count === 0 && !checked;
  return (
    <label className={cn("group flex min-h-10 cursor-pointer items-center gap-2.5 rounded-full px-2.5 text-sm transition-colors", disabled ? "cursor-default opacity-40" : "hover:bg-white/[0.06]")}>
      <input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={onChange} />
      <span
        className={cn(
          "grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-signal/60",
          checked ? "border-signal bg-signal text-black" : "border-white/30 group-hover:border-white/60",
        )}
        aria-hidden
      >
        {checked && <Check className="size-3" strokeWidth={3} />}
      </span>
      <span className={cn("flex min-w-0 flex-1 items-center gap-2 truncate", checked ? "text-bone" : "text-ash")}>{children}</span>
      <span className="text-xs tabular-nums text-smoke">{count}</span>
    </label>
  );
}

function SearchableGroup({
  title,
  items,
  selected,
  counts,
  onToggle,
  renderIcon,
}: {
  title: string;
  items: { id: string; name: string }[];
  selected: string[];
  counts: Map<string, number>;
  onToggle: (id: string) => void;
  renderIcon?: (id: string) => React.ReactNode;
}) {
  const [filter, setFilter] = useState("");
  const [expanded, setExpanded] = useState(false);
  const f = filter.trim().toLowerCase();
  const shown = f ? items.filter((i) => i.name.toLowerCase().includes(f)) : items;
  const limit = 7;
  const list = expanded || f ? shown : shown.slice(0, limit);
  return (
    <FilterGroup title={title}>
      {items.length > limit && (
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={`Filter ${title.toLowerCase()}s…`}
          aria-label={`Filter ${title.toLowerCase()} list`}
          className="mb-1.5 h-10 w-full rounded-full bg-white/[0.06] px-4 text-base text-bone placeholder:text-smoke focus:bg-white/10 focus:outline-none focus-visible:outline-2 focus-visible:outline-signal sm:text-sm"
        />
      )}
      {list.map((i) => (
        <Option key={i.id} checked={selected.includes(i.id)} count={counts.get(i.id) ?? 0} onChange={() => onToggle(i.id)}>
          {renderIcon?.(i.id)}
          <span className="truncate">{i.name}</span>
        </Option>
      ))}
      {!f && shown.length > limit && (
        <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-1 min-h-9 px-2.5 text-sm font-medium text-signal hover:underline">
          {expanded ? "Show fewer" : `Show all ${shown.length}`}
        </button>
      )}
      {f && shown.length === 0 && <p className="px-1.5 py-1 text-xs text-smoke">No matches</p>}
    </FilterGroup>
  );
}

/* ── Active filter chips ────────────────────────────────────── */

function activeChips(
  s: ExploreState,
  preset: ExplorePreset,
  cats: Map<string, ExploreCategory>,
  countries: { id: string; name: string }[],
  mfrs: { id: string; name: string }[],
) {
  const chips: { key: string; label: string; remove: (s: ExploreState) => ExploreState }[] = [];
  const name = (list: { id: string; name: string }[], id: string) => list.find((x) => x.id === id)?.name ?? id;
  const drop = (k: "cat" | "country" | "mfr" | "era" | "status" | "ver" | "type", v: string) => (st: ExploreState) => ({ ...st, [k]: (st[k] as string[]).filter((x) => x !== v) });
  if (s.domain && !preset.domain) chips.push({ key: "domain", label: s.domain === "firearms" ? "Firearms" : "Missiles", remove: (st) => ({ ...st, domain: null }) });
  if (!preset.categoryId) s.cat.forEach((c) => chips.push({ key: `cat-${c}`, label: cats.get(c)?.name ?? c, remove: drop("cat", c) }));
  s.country.forEach((c) => chips.push({ key: `country-${c}`, label: name(countries, c), remove: drop("country", c) }));
  s.mfr.forEach((m) => chips.push({ key: `mfr-${m}`, label: name(mfrs, m), remove: drop("mfr", m) }));
  s.era.forEach((e) => chips.push({ key: `era-${e}`, label: ERA_LABELS[e], remove: drop("era", e) }));
  s.status.forEach((st) => chips.push({ key: `status-${st}`, label: st === "unknown" ? "Status not documented" : STATUS_LABELS[st], remove: drop("status", st) }));
  s.type.forEach((t) => chips.push({ key: `type-${t}`, label: ENTITY_LABELS[t], remove: drop("type", t) }));
  s.ver.forEach((v) => chips.push({ key: `ver-${v}`, label: VERIFICATION_LABELS[v], remove: drop("ver", v) }));
  if (s.media) chips.push({ key: "media", label: "Has 3D model", remove: (st) => ({ ...st, media: null }) });
  return chips;
}
