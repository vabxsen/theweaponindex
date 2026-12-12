import Fuse, { type IFuseOptions } from "fuse.js";
import type { WeaponSummary } from "./types";

/** Lower-case, strip diacritics (Škorpion → skorpion) and normalise the multiplication sign. */
export function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/×/g, "x")
    .toLowerCase()
    .trim();
}

/** Alphanumeric-only form so "AK-47", "ak 47" and "ak47" are identical. */
export function compactText(input: string): string {
  return normalizeText(input).replace(/[^a-z0-9]/g, "");
}

export interface SearchDoc {
  id: string;
  name: string;
  aliases: string[];
  compact: string[];
  manufacturers: string[];
  countries: string[];
  category: string;
  classification: string;
}

/** The fields search needs — satisfied by WeaponSummary and by the slimmer /api/index entries. */
export type SearchableWeapon = Pick<WeaponSummary, "id" | "name" | "aliases" | "manufacturerNames" | "countryNames" | "categoryName" | "classification">;

export function toSearchDoc(w: SearchableWeapon): SearchDoc {
  const names = [w.name, ...w.aliases];
  return {
    id: w.id,
    name: normalizeText(w.name),
    aliases: w.aliases.map(normalizeText),
    compact: names.map(compactText),
    manufacturers: w.manufacturerNames.map(normalizeText),
    countries: w.countryNames.map(normalizeText),
    category: normalizeText(w.categoryName),
    classification: normalizeText(w.classification),
  };
}

export const FUSE_OPTIONS: IFuseOptions<SearchDoc> = {
  includeScore: true,
  ignoreLocation: true,
  threshold: 0.34,
  minMatchCharLength: 2,
  keys: [
    { name: "name", weight: 3 },
    { name: "aliases", weight: 2.5 },
    { name: "compact", weight: 2 },
    { name: "manufacturers", weight: 1.4 },
    { name: "countries", weight: 1.2 },
    { name: "category", weight: 1 },
    { name: "classification", weight: 0.8 },
  ],
};

export interface WeaponSearcher {
  search(query: string): { id: string; score: number }[];
}

/**
 * Hybrid search: exact/prefix matches on compact names and aliases always rank
 * first (so "m4a1", "ak47" or "g17" land on the right record), then fuzzy matches
 * across names, manufacturers, countries, categories and classifications.
 */
export function createSearcher(items: SearchableWeapon[]): WeaponSearcher {
  const docs = items.map(toSearchDoc);
  const fuse = new Fuse(docs, FUSE_OPTIONS);
  return {
    search(query: string) {
      const q = normalizeText(query);
      if (!q) return docs.map((d) => ({ id: d.id, score: 1 }));
      const cq = compactText(q);
      const scores = new Map<string, number>();
      const put = (id: string, score: number) => {
        const prev = scores.get(id);
        if (prev === undefined || score < prev) scores.set(id, score);
      };
      if (cq.length >= 2) {
        for (const d of docs) {
          if (d.compact.some((c) => c === cq)) put(d.id, 0);
          else if (d.compact.some((c) => c.startsWith(cq))) put(d.id, 0.02);
          else if (cq.length >= 3 && d.compact.some((c) => c.includes(cq))) put(d.id, 0.08);
        }
      }
      for (const r of fuse.search(q)) put(r.item.id, 0.1 + (r.score ?? 1));
      return [...scores.entries()].map(([id, score]) => ({ id, score })).sort((a, b) => a.score - b.score);
    },
  };
}
