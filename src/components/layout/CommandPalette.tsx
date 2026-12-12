"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog, VisuallyHidden } from "radix-ui";
import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react";
import { createSearcher, type WeaponSearcher } from "@/lib/data/search";
import type { IndexPayload } from "@/app/api/index/route";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { Flag } from "@/components/ui/Flag";
import { cn } from "@/lib/utils";

const OPEN_EVENT = "twi:palette";
export const openPalette = () => window.dispatchEvent(new Event(OPEN_EVENT));

let payloadPromise: Promise<IndexPayload> | null = null;
const loadIndex = () => (payloadPromise ??= fetch("/api/index").then((r) => r.json() as Promise<IndexPayload>));

type Result = { key: string; href: string; title: string; meta: string; icon: string; countries?: string[]; kind: string };

const PAGES: Result[] = [
  { key: "p-explore", href: "/explore", title: "Explore the archive", meta: "Search, filter and sort every record", icon: "assault-rifle", kind: "Page" },
  { key: "p-firearms", href: "/firearms", title: "Firearms", meta: "Handguns to machine guns", icon: "handgun", kind: "Page" },
  { key: "p-missiles", href: "/missiles", title: "Missile systems", meta: "Ballistic to hypersonic", icon: "ballistic", kind: "Page" },
  { key: "p-countries", href: "/countries", title: "Countries", meta: "Records by country of origin", icon: "cruise", kind: "Page" },
  { key: "p-manufacturers", href: "/manufacturers", title: "Manufacturers", meta: "Designers and producers", icon: "machine-gun", kind: "Page" },
  { key: "p-compare", href: "/compare", title: "Compare", meta: "Side-by-side documented facts", icon: "sam", kind: "Page" },
  { key: "p-about", href: "/about", title: "About & methodology", meta: "Sources, verification, policy", icon: "aam", kind: "Page" },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpenState] = useState(false);
  const [query, setQueryState] = useState("");
  const [payload, setPayload] = useState<IndexPayload | null>(null);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const setOpen = useCallback((next: boolean | ((o: boolean) => boolean)) => {
    setOpenState((prev) => {
      const value = typeof next === "function" ? next(prev) : next;
      if (!value) setQueryState("");
      return value;
    });
  }, []);
  const setQuery = (q: string) => {
    setQueryState(q);
    setActive(0);
  };

  useEffect(() => {
    const onOpen = () => setOpen(true);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !(e.target as HTMLElement)?.closest?.("input,textarea,[contenteditable=true]")) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOpen);
      window.removeEventListener("keydown", onKey);
    };
  }, [setOpen]);

  useEffect(() => {
    if (open && !payload) loadIndex().then(setPayload).catch(() => (payloadPromise = null));
  }, [open, payload]);

  const searcher: WeaponSearcher | null = useMemo(() => (payload ? createSearcher(payload.weapons) : null), [payload]);

  const results: Result[] = useMemo(() => {
    const q = query.trim();
    if (!payload) return [];
    const cats = new Map(payload.categories.map((c) => [c.id, c]));
    const byId = new Map(payload.weapons.map((w) => [w.id, w]));
    if (!q) {
      return [
        ...PAGES,
        ...payload.categories.map((c) => ({ key: `c-${c.id}`, href: `/category/${c.slug}`, title: c.name, meta: `${c.count} records`, icon: c.icon, kind: "Category" })),
      ];
    }
    const weaponHits = (searcher?.search(q) ?? []).slice(0, 8).map(({ id }) => {
      const w = byId.get(id)!;
      const cat = cats.get(w.categoryId);
      return {
        key: w.id,
        href: `/weapons/${w.slug}`,
        title: w.name,
        meta: [cat?.name, w.introductionYear ?? undefined].filter(Boolean).join(" · "),
        icon: cat?.icon ?? "cruise",
        countries: w.countryIds,
        kind: "Record",
      };
    });
    const ql = q.toLowerCase();
    const catHits = payload.categories
      .filter((c) => c.name.toLowerCase().includes(ql) || c.code.toLowerCase() === ql)
      .map((c) => ({ key: `c-${c.id}`, href: `/category/${c.slug}`, title: c.name, meta: `${c.count} records`, icon: c.icon, kind: "Category" }));
    const pageHits = PAGES.filter((p) => p.title.toLowerCase().includes(ql));
    return [...weaponHits, ...catHits, ...pageHits];
  }, [query, payload, searcher]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const go = useCallback(
    (r: Result | undefined) => {
      if (!r) return;
      setOpen(false);
      router.push(r.href);
    },
    [router, setOpen],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) go(results[active]);
      else if (query.trim()) {
        setOpen(false);
        router.push(`/explore?q=${encodeURIComponent(query.trim())}`);
      }
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-md dialog-overlay" />
        <Dialog.Content
          data-lenis-prevent
          onKeyDown={onKeyDown}
          className="dialog-content fixed left-1/2 top-[12vh] z-[81] w-[min(680px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-md bg-[#161616]/90 shadow-[0_40px_120px_-20px_rgb(0_0_0/0.9)] ring-1 ring-white/10 backdrop-blur-2xl"
        >
          <VisuallyHidden.Root>
            <Dialog.Title>Search the archive</Dialog.Title>
            <Dialog.Description>Type a weapon name, alias, manufacturer, country or category.</Dialog.Description>
          </VisuallyHidden.Root>
          <div className="m-2 flex items-center gap-3 rounded-full bg-white/[0.07] pl-4 pr-1">
            <Search className="size-5 text-signal" aria-hidden />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search records — try “ak47”, “BrahMos”, “Glock”, “Sweden”…"
              className="h-12 flex-1 bg-transparent text-base text-bone placeholder:text-smoke focus:outline-none"
              aria-label="Search the archive"
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-results"
              aria-activedescendant={results[active] ? `palette-${results[active].key}` : undefined}
              aria-autocomplete="list"
            />
            <Dialog.Close className="grid size-10 place-items-center rounded-full text-smoke hover:bg-white/10 hover:text-bone" aria-label="Close search">
              <X className="size-4" />
            </Dialog.Close>
          </div>
          <ul id="palette-results" ref={listRef} role="listbox" className="max-h-[56vh] overflow-y-auto px-2 pb-2">
            {!payload && <li className="px-3 py-8 text-center text-sm text-smoke">Loading index…</li>}
            {payload && results.length === 0 && (
              <li className="px-3 py-8 text-center text-sm text-ash">
                No records match “{query}”. Press <kbd className="rounded-full bg-white/10 px-2 text-xs">Enter</kbd> to search in Explore.
              </li>
            )}
            {results.map((r, i) => (
              <li
                key={r.key}
                id={`palette-${r.key}`}
                data-index={i}
                role="option"
                aria-selected={i === active}
                onMouseMove={() => setActive(i)}
                onClick={() => go(r)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-[0.875rem] px-3 py-2.5 transition-colors",
                  i === active ? "bg-white/[0.08] text-bone" : "text-ash",
                )}
              >
                <CategoryIcon icon={r.icon} className={cn("w-10", i === active ? "text-signal" : "text-iron")} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[0.95rem] font-bold tracking-[-0.02em] text-bone">{r.title}</div>
                  <div className="truncate text-xs text-smoke">{r.meta}</div>
                </div>
                {r.countries && (
                  <div className="flex gap-1">
                    {r.countries.slice(0, 3).map((c) => (
                      <Flag key={c} id={c} />
                    ))}
                  </div>
                )}
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs capitalize text-ash">{r.kind}</span>
                {i === active && (
                  <span className="grid size-7 place-items-center rounded-full bg-signal text-black" aria-hidden>
                    <ArrowRight className="size-3.5" />
                  </span>
                )}
              </li>
            ))}
          </ul>
          <div className="flex items-center justify-between border-t border-white/10 px-4 py-2.5 text-xs text-smoke">
            <span className="flex items-center gap-3">
              <span>↑↓ navigate</span>
              <span className="flex items-center gap-1">
                <CornerDownLeft className="size-3" /> open
              </span>
              <span>esc close</span>
            </span>
            <span>{payload ? `${payload.weapons.length} records indexed` : ""}</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
