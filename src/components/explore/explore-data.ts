import "server-only";
import type { Archive } from "@/lib/data";
import type { ExplorePreset } from "@/lib/explore";
import type { ExploreCategory } from "./Explore";

/** Builds the serialisable props for <Explore>, scoped to a domain or category when preset. */
export function exploreProps(archive: Archive, preset: ExplorePreset = {}) {
  let pool = archive.weapons;
  if (preset.domain) pool = pool.filter((w) => w.domain === preset.domain);
  if (preset.categoryId) pool = archive.weaponsInCategory(preset.categoryId);

  const weapons = archive.summaries(pool);
  const categories: ExploreCategory[] = archive.categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    shortName: c.shortName,
    code: c.code,
    accent: c.accent,
    icon: c.icon,
    domain: c.domain,
    order: c.order,
  }));
  const countryIds = new Set(weapons.flatMap((w) => w.countryIds));
  const manufacturerIds = new Set(weapons.flatMap((w) => w.manufacturerIds));
  const countries = archive.snapshot.countries
    .filter((c) => countryIds.has(c.id))
    .map((c) => ({ id: c.id, name: c.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const manufacturers = archive.snapshot.manufacturers
    .filter((m) => manufacturerIds.has(m.id))
    .map((m) => ({ id: m.id, name: m.name }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { weapons, categories, countries, manufacturers, preset };
}
