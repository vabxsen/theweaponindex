import { describe, expect, it } from "vitest";
import { compactText, createSearcher, normalizeText } from "../src/lib/data/search";
import { DEFAULT_STATE, activeFilterCount, parseState, runExplore, serializeState, type ExploreState } from "../src/lib/explore";
import { loadArchive } from "./helpers";

const archive = loadArchive();
const summaries = archive.summaries();
const searcher = createSearcher(summaries);
const order = new Map(archive.categories.map((c) => [c.id, c.order]));
const top = (q: string) => searcher.search(q)[0]?.id;
const run = (s: Partial<ExploreState>) => runExplore(summaries, { ...DEFAULT_STATE, ...s }, searcher, order);

describe("search normalisation", () => {
  it("strips diacritics and case", () => {
    expect(normalizeText("Škorpion vz. 61")).toBe("skorpion vz. 61");
    expect(compactText("AK-47")).toBe("ak47");
  });

  it.each([
    ["ak47", "ak-47"],
    ["AK 47", "ak-47"],
    ["m4a1", "m4-carbine"],
    ["skorpion", "skorpion-vz-61"],
    ["g17", "glock-17"],
    ["brahmos", "brahmos"],
  ])("“%s” finds %s first", (q, slug) => {
    const w = archive.weapon(slug);
    expect(w, `fixture ${slug} exists`).toBeTruthy();
    expect(top(q)).toBe(w!.id);
  });

  it("matches manufacturers and countries", () => {
    const ids = new Set(searcher.search("Heckler & Koch").slice(0, 10).map((h) => h.id));
    expect([...ids].some((id) => archive.weapons.find((w) => w.id === id)?.manufacturers.some((m) => m.manufacturerId.includes("heckler")))).toBe(true);
  });
});

describe("explore filters and sorting", () => {
  it("filters by domain", () => {
    const r = run({ domain: "missiles" });
    expect(r.items.length).toBe(archive.weaponsInDomain("missiles").length);
    expect(r.items.every((w) => w.domain === "missiles")).toBe(true);
  });

  it("ORs within a facet and ANDs across facets", () => {
    const r = run({ country: ["de", "ru"], domain: "firearms" });
    expect(r.items.length).toBeGreaterThan(0);
    for (const w of r.items) {
      expect(w.domain).toBe("firearms");
      expect(w.countryIds.some((c) => c === "de" || c === "ru")).toBe(true);
    }
  });

  it("includes secondary categories when filtering by category", () => {
    const r = run({ cat: ["anti-ship-missiles"] });
    expect(r.items.length).toBe(archive.categoryCount("anti-ship-missiles"));
  });

  it("facet counts ignore their own selection", () => {
    const r = run({ country: ["de"] });
    const ru = r.counts.country.get("ru") ?? 0;
    expect(ru).toBe(archive.weaponsByCountry("ru").length);
  });

  it("sorts undated records last in both year orders", () => {
    for (const sort of ["year-asc", "year-desc"] as const) {
      const items = run({ sort }).items;
      const firstUndated = items.findIndex((w) => w.introductionYear == null && w.developmentStart == null);
      if (firstUndated >= 0) expect(items.slice(firstUndated).every((w) => w.introductionYear == null && w.developmentStart == null)).toBe(true);
    }
    const asc = run({ sort: "year-asc" }).items.filter((w) => w.introductionYear != null);
    expect((asc[0].introductionYear ?? asc[0].developmentStart)!).toBeLessThanOrEqual((asc.at(-1)!.introductionYear ?? asc.at(-1)!.developmentStart)!);
  });

  it("round-trips URL state and respects presets", () => {
    const state: ExploreState = { ...DEFAULT_STATE, q: "ak", country: ["ru", "cn"], sort: "name", view: "list", media: "3d" };
    expect(parseState(new URLSearchParams(serializeState(state)))).toEqual(state);
    const preset = { categoryId: "handguns" };
    const parsed = parseState(new URLSearchParams("cat=shotguns"), preset);
    expect(parsed.cat).toEqual(["handguns"]);
    expect(serializeState(parsed, preset)).toBe("");
    expect(activeFilterCount(parsed, preset)).toBe(0);
  });

  it("returns nothing (not everything) for a query with no matches", () => {
    expect(run({ q: "zzzzqqqq" }).items.length).toBe(0);
  });
});
