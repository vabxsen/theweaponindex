import type { Domain, EntityType, EraId, OperationalStatus, VerificationStatus, WeaponSummary } from "./data/types";
import type { WeaponSearcher } from "./data/search";

export type SortKey = "relevance" | "name" | "year-desc" | "year-asc" | "category";
export type StatusFilter = OperationalStatus | "unknown";

export interface ExploreState {
  q: string;
  domain: Domain | null;
  cat: string[];
  country: string[];
  mfr: string[];
  era: EraId[];
  status: StatusFilter[];
  ver: VerificationStatus[];
  type: EntityType[];
  media: "3d" | null;
  sort: SortKey;
  view: "grid" | "list";
}

export interface ExplorePreset {
  domain?: Domain;
  categoryId?: string;
}

export const DEFAULT_STATE: ExploreState = {
  q: "",
  domain: null,
  cat: [],
  country: [],
  mfr: [],
  era: [],
  status: [],
  ver: [],
  type: [],
  media: null,
  sort: "relevance",
  view: "grid",
};

export const SORT_LABELS: Record<SortKey, string> = {
  relevance: "Relevance",
  name: "Name A–Z",
  "year-desc": "Newest first",
  "year-asc": "Oldest first",
  category: "Category",
};

const LIST_KEYS = ["cat", "country", "mfr", "era", "status", "ver", "type"] as const;
type ListKey = (typeof LIST_KEYS)[number];

const DOMAINS: Domain[] = ["firearms", "missiles"];
const SORTS = Object.keys(SORT_LABELS) as SortKey[];

export function parseState(sp: Pick<URLSearchParams, "get">, preset: ExplorePreset = {}): ExploreState {
  const list = (k: string) =>
    (sp.get(k) ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  const domain = sp.get("domain") as Domain | null;
  const sort = sp.get("sort") as SortKey | null;
  return {
    q: sp.get("q") ?? "",
    domain: preset.domain ?? (domain && DOMAINS.includes(domain) ? domain : null),
    cat: preset.categoryId ? [preset.categoryId] : list("cat"),
    country: list("country"),
    mfr: list("mfr"),
    era: list("era") as EraId[],
    status: list("status") as StatusFilter[],
    ver: list("ver") as VerificationStatus[],
    type: list("type") as EntityType[],
    media: sp.get("media") === "3d" ? "3d" : null,
    sort: sort && SORTS.includes(sort) ? sort : "relevance",
    view: sp.get("view") === "list" ? "list" : "grid",
  };
}

export function serializeState(s: ExploreState, preset: ExplorePreset = {}): string {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set("q", s.q.trim());
  if (s.domain && !preset.domain) p.set("domain", s.domain);
  for (const k of LIST_KEYS) {
    if (k === "cat" && preset.categoryId) continue;
    if (s[k].length) p.set(k, s[k].join(","));
  }
  if (s.media) p.set("media", s.media);
  if (s.sort !== "relevance") p.set("sort", s.sort);
  if (s.view !== "grid") p.set("view", s.view);
  return p.toString();
}

export function activeFilterCount(s: ExploreState, preset: ExplorePreset = {}) {
  let n = 0;
  if (s.domain && !preset.domain) n++;
  for (const k of LIST_KEYS) if (!(k === "cat" && preset.categoryId)) n += s[k].length;
  if (s.media) n++;
  return n;
}

type Facet = "domain" | ListKey | "media";

function matches(w: WeaponSummary, s: ExploreState, skip?: Facet): boolean {
  if (skip !== "domain" && s.domain && w.domain !== s.domain) return false;
  if (skip !== "cat" && s.cat.length && !s.cat.some((c) => c === w.categoryId || w.secondaryCategoryIds.includes(c))) return false;
  if (skip !== "country" && s.country.length && !s.country.some((c) => w.countryIds.includes(c))) return false;
  if (skip !== "mfr" && s.mfr.length && !s.mfr.some((m) => w.manufacturerIds.includes(m))) return false;
  if (skip !== "era" && s.era.length && !s.era.includes(w.era)) return false;
  if (skip !== "status" && s.status.length && !s.status.includes(w.status ?? "unknown")) return false;
  if (skip !== "ver" && s.ver.length && !s.ver.includes(w.verification)) return false;
  if (skip !== "type" && s.type.length && !s.type.includes(w.entityType)) return false;
  if (skip !== "media" && s.media === "3d" && !w.hasModel) return false;
  return true;
}

export interface ExploreResult {
  items: WeaponSummary[];
  /** For each facet, how many results each option would yield with the other filters applied. */
  counts: Record<Facet, Map<string, number>>;
}

export function runExplore(
  all: WeaponSummary[],
  s: ExploreState,
  searcher: WeaponSearcher | null,
  categoryOrder: Map<string, number>,
): ExploreResult {
  // 1. Text search narrows the pool and supplies relevance scores.
  let pool = all;
  let score: Map<string, number> | null = null;
  if (s.q.trim() && searcher) {
    const hits = searcher.search(s.q);
    score = new Map(hits.map((h) => [h.id, h.score]));
    pool = all.filter((w) => score!.has(w.id));
  }

  // 2. Facet counts (each facet ignores its own selection).
  const facets: Facet[] = ["domain", "cat", "country", "mfr", "era", "status", "ver", "type", "media"];
  const counts = Object.fromEntries(facets.map((f) => [f, new Map<string, number>()])) as ExploreResult["counts"];
  const bump = (f: Facet, key: string) => counts[f].set(key, (counts[f].get(key) ?? 0) + 1);
  for (const w of pool) {
    for (const f of facets) {
      if (!matches(w, s, f)) continue;
      switch (f) {
        case "domain": bump(f, w.domain); break;
        case "cat": new Set([w.categoryId, ...w.secondaryCategoryIds]).forEach((c) => bump(f, c)); break;
        case "country": w.countryIds.forEach((c) => bump(f, c)); break;
        case "mfr": w.manufacturerIds.forEach((m) => bump(f, m)); break;
        case "era": bump(f, w.era); break;
        case "status": bump(f, w.status ?? "unknown"); break;
        case "ver": bump(f, w.verification); break;
        case "type": bump(f, w.entityType); break;
        case "media": if (w.hasModel) bump(f, "3d"); break;
      }
    }
  }

  // 3. Filter and sort.
  const items = pool.filter((w) => matches(w, s));
  const byName = (a: WeaponSummary, b: WeaponSummary) => a.name.localeCompare(b.name, "en", { numeric: true });
  const yearOf = (w: WeaponSummary) => w.introductionYear ?? w.developmentStart;
  const byYear = (dir: 1 | -1) => (a: WeaponSummary, b: WeaponSummary) => {
    const ya = yearOf(a);
    const yb = yearOf(b);
    if (ya == null && yb == null) return byName(a, b);
    if (ya == null) return 1; // undated always last
    if (yb == null) return -1;
    return (ya - yb) * dir || byName(a, b);
  };
  const byCategory = (a: WeaponSummary, b: WeaponSummary) =>
    (categoryOrder.get(a.categoryId) ?? 99) - (categoryOrder.get(b.categoryId) ?? 99) || byName(a, b);

  switch (s.sort) {
    case "name": items.sort(byName); break;
    case "year-desc": items.sort(byYear(-1)); break;
    case "year-asc": items.sort(byYear(1)); break;
    case "category": items.sort(byCategory); break;
    default:
      if (score) items.sort((a, b) => score!.get(a.id)! - score!.get(b.id)! || byName(a, b));
      else items.sort(byCategory);
  }
  return { items, counts };
}
