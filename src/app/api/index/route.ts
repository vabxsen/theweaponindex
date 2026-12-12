import { getArchive } from "@/lib/data";
import type { WeaponSummary } from "@/lib/data/types";

/** Compact search index fetched lazily by the command palette. Built once at build time. */
export const dynamic = "force-static";

export type IndexEntry = Pick<
  WeaponSummary,
  "id" | "slug" | "name" | "aliases" | "categoryId" | "categoryName" | "countryIds" | "countryNames" | "manufacturerNames" | "classification" | "introductionYear"
>;
export interface IndexPayload {
  weapons: IndexEntry[];
  categories: { id: string; slug: string; name: string; code: string; icon: string; count: number }[];
}

export async function GET() {
  const archive = await getArchive();
  const payload: IndexPayload = {
    weapons: archive.summaries().map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      aliases: s.aliases,
      categoryId: s.categoryId,
      categoryName: s.categoryName,
      countryIds: s.countryIds,
      countryNames: s.countryNames,
      manufacturerNames: s.manufacturerNames,
      classification: s.classification,
      introductionYear: s.introductionYear,
    })),
    categories: archive.categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, code: c.code, icon: c.icon, count: archive.categoryCount(c.id) })),
  };
  return Response.json(payload);
}
