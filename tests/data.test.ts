import { describe, expect, it } from "vitest";
import { ALLOWED_MODEL_LICENSES } from "../src/lib/data/schema";
import { loadArchive, loadSeed } from "./helpers";

describe("seed data", () => {
  const { snapshot, errors } = loadSeed();

  it("validates with no errors", () => {
    expect(errors).toEqual([]);
  });

  it("has at least 100 records", () => {
    expect(snapshot.weapons.length).toBeGreaterThanOrEqual(100);
  });

  it("has unique slugs and ids", () => {
    const slugs = snapshot.weapons.map((w) => w.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("cites at least one source per record", () => {
    for (const w of snapshot.weapons) expect(w.sourceIds.length, w.slug).toBeGreaterThan(0);
  });

  it("resolves every reference", () => {
    const cats = new Set(snapshot.categories.map((c) => c.id));
    const countries = new Set(snapshot.countries.map((c) => c.id));
    const mfrs = new Set(snapshot.manufacturers.map((m) => m.id));
    const sources = new Set(snapshot.sources.map((s) => s.id));
    const weapons = new Set(snapshot.weapons.map((w) => w.id));
    for (const w of snapshot.weapons) {
      expect(cats.has(w.categoryId), w.slug).toBe(true);
      w.secondaryCategoryIds.forEach((c) => expect(cats.has(c), `${w.slug} → ${c}`).toBe(true));
      w.countryIds.forEach((c) => expect(countries.has(c), `${w.slug} → ${c}`).toBe(true));
      w.manufacturers.forEach((m) => expect(mfrs.has(m.manufacturerId), `${w.slug} → ${m.manufacturerId}`).toBe(true));
      w.sourceIds.forEach((s) => expect(sources.has(s), `${w.slug} → ${s}`).toBe(true));
      w.relatedIds.forEach((r) => expect(weapons.has(r), `${w.slug} → ${r}`).toBe(true));
      if (w.familyId) expect(weapons.has(w.familyId), `${w.slug} family`).toBe(true);
    }
  });

  it("keeps cartridges to firearms", () => {
    for (const w of snapshot.weapons) if (w.domain === "missiles") expect(w.cartridge, w.slug).toBeNull();
  });

  it("only uses allowed model licences and never unverified models", () => {
    for (const m of snapshot.models) {
      expect(ALLOWED_MODEL_LICENSES).toContain(m.license);
      expect(m.verified, m.id).toBe(true);
      expect(m.attribution.length).toBeGreaterThan(10);
    }
  });

  it("only uses reviewed images from Wikimedia Commons with a licence", () => {
    for (const i of snapshot.images) {
      expect(i.url.startsWith("https://upload.wikimedia.org/"), i.id).toBe(true);
      expect(i.url.includes("?"), `${i.id} has query params`).toBe(false);
      expect(i.license.length, i.id).toBeGreaterThan(0);
      expect(i.reviewed, i.id).toBe(true);
    }
  });

  it("contains no numeric performance fields", () => {
    const banned = /\b(range|max(imum)? range|muzzle velocity|rate of fire|warhead|payload|cep|accuracy|penetration)\b\s*[:=]/i;
    for (const w of snapshot.weapons) {
      expect(Object.keys(w)).not.toContain("range");
      expect(Object.keys(w)).not.toContain("performance");
      expect(banned.test(w.description), w.slug).toBe(false);
    }
  });
});

describe("derived statistics", () => {
  const archive = loadArchive();
  const s = archive.stats();

  it("matches the raw record counts", () => {
    expect(s.weapons).toBe(archive.weapons.length);
    expect(s.firearms + s.missiles).toBe(s.weapons);
    expect(s.verified + s.partial + s.needsVerification).toBe(s.weapons);
  });

  it("counts countries and manufacturers from records, not the reference lists", () => {
    const countries = new Set(archive.weapons.flatMap((w) => w.countryIds));
    const mfrs = new Set(archive.weapons.flatMap((w) => w.manufacturers.map((m) => m.manufacturerId)));
    expect(s.countries).toBe(countries.size);
    expect(s.manufacturers).toBe(mfrs.size);
  });

  it("counts category membership including secondary categories", () => {
    for (const c of archive.categories) {
      const expected = archive.weapons.filter((w) => w.categoryId === c.id || w.secondaryCategoryIds.includes(c.id)).length;
      expect(archive.categoryCount(c.id), c.id).toBe(expected);
    }
  });

  it("reports models only for weapons that have one", () => {
    expect(s.models).toBe(new Set(archive.snapshot.models.map((m) => m.weaponId)).size);
  });
});
