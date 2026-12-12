import {
  categorySchema,
  countrySchema,
  imageSchema,
  manufacturerSchema,
  modelSchema,
  weaponRecordSchema,
  type WeaponRecordInput,
} from "./schema";
import type {
  ArchiveSnapshot,
  Category,
  Country,
  EraId,
  Manufacturer,
  Model3D,
  Source,
  Weapon,
  WeaponImage,
} from "./types";

export interface RawSeed {
  categories: unknown[];
  countries: unknown[];
  manufacturers: unknown[];
  weapons: unknown[];
  images: unknown[];
  models: unknown[];
}

export interface NormalizeResult {
  snapshot: ArchiveSnapshot;
  errors: string[];
  warnings: string[];
}

export function eraForYear(year: number | null): EraId {
  if (year == null) return "unknown";
  if (year < 1945) return "pre-1945";
  if (year < 1970) return "1945-1969";
  if (year < 1990) return "1970-1989";
  if (year < 2010) return "1990-2009";
  return "2010-present";
}

function hashId(input: string): string {
  // Small, stable, dependency-free hash (FNV-1a) for source ids derived from URLs.
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

function parseAll<T>(label: string, schema: { safeParse: (v: unknown) => { success: boolean; data?: T; error?: { issues: { path: PropertyKey[]; message: string }[] } } }, items: unknown[], errors: string[]): T[] {
  const out: T[] = [];
  items.forEach((item, i) => {
    const res = schema.safeParse(item);
    if (res.success && res.data) out.push(res.data);
    else {
      const id = (item as { slug?: string; id?: string })?.slug ?? (item as { id?: string })?.id ?? `#${i}`;
      for (const issue of res.error?.issues ?? []) {
        errors.push(`${label} ${id}: ${issue.path.map(String).join(".")} — ${issue.message}`);
      }
    }
  });
  return out;
}

/**
 * Validates raw seed data and converts it into normalised entities, collecting
 * every referential-integrity problem rather than stopping at the first one.
 */
export function normalizeSeed(raw: RawSeed): NormalizeResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const categories = parseAll("category", categorySchema, raw.categories, errors) as Category[];
  const countries = parseAll("country", countrySchema, raw.countries, errors) as Country[];
  const manufacturers = parseAll("manufacturer", manufacturerSchema, raw.manufacturers, errors) as Manufacturer[];
  const records = parseAll<WeaponRecordInput>("weapon", weaponRecordSchema, raw.weapons, errors);
  const imagesIn = parseAll("image", imageSchema, raw.images, errors);
  const modelsIn = parseAll("model", modelSchema, raw.models, errors);

  const catById = new Map(categories.map((c) => [c.id, c]));
  const countryIds = new Set(countries.map((c) => c.id));
  const manufacturerIds = new Set(manufacturers.map((m) => m.id));

  // Uniqueness
  const dup = <T>(label: string, items: T[], key: (t: T) => string) => {
    const seen = new Set<string>();
    for (const it of items) {
      const k = key(it);
      if (seen.has(k)) errors.push(`duplicate ${label}: ${k}`);
      seen.add(k);
    }
  };
  dup("category", categories, (c) => c.id);
  dup("country", countries, (c) => c.id);
  dup("country slug", countries, (c) => c.slug);
  dup("manufacturer", manufacturers, (m) => m.id);
  dup("weapon slug", records, (w) => w.slug);
  dup("model", modelsIn, (m) => m.id);

  for (const m of manufacturers) {
    if (!countryIds.has(m.countryId)) errors.push(`manufacturer ${m.id}: unknown country "${m.countryId}"`);
  }

  const slugs = new Set(records.map((r) => r.slug));
  const sources = new Map<string, Source>();
  const weapons: Weapon[] = [];

  for (const r of records) {
    const cat = catById.get(r.category);
    if (!cat) errors.push(`weapon ${r.slug}: unknown category "${r.category}"`);
    for (const sc of r.secondaryCategories) {
      if (!catById.has(sc)) errors.push(`weapon ${r.slug}: unknown secondary category "${sc}"`);
      if (sc === r.category) warnings.push(`weapon ${r.slug}: secondary category repeats primary`);
    }
    for (const c of r.countries) if (!countryIds.has(c)) errors.push(`weapon ${r.slug}: unknown country "${c}"`);
    for (const m of r.manufacturers)
      if (!manufacturerIds.has(m.id)) errors.push(`weapon ${r.slug}: unknown manufacturer "${m.id}"`);
    for (const rel of r.related) {
      if (!slugs.has(rel)) errors.push(`weapon ${r.slug}: unknown related weapon "${rel}"`);
      if (rel === r.slug) errors.push(`weapon ${r.slug}: relates to itself`);
    }
    if (r.family && !slugs.has(r.family)) errors.push(`weapon ${r.slug}: unknown family "${r.family}"`);
    for (const v of r.variants)
      if (v.linkedSlug && !slugs.has(v.linkedSlug))
        errors.push(`weapon ${r.slug}: variant "${v.name}" links to unknown "${v.linkedSlug}"`);
    if (r.refs.length === 0 && !r.wikipedia) errors.push(`weapon ${r.slug}: has no references`);
    if (r.cartridge && cat?.domain === "missiles") warnings.push(`weapon ${r.slug}: cartridge set on a missile record`);
    if (r.developmentPeriod?.start && r.developmentPeriod.end && r.developmentPeriod.start > r.developmentPeriod.end)
      errors.push(`weapon ${r.slug}: development period starts after it ends`);
    if (r.introductionYear && r.developmentPeriod?.start && r.introductionYear < r.developmentPeriod.start)
      warnings.push(`weapon ${r.slug}: introduced before development began`);

    // Sources: authored refs plus automatically-attached Wikipedia / Wikidata entries.
    const sourceIds: string[] = [];
    const addSource = (s: Omit<Source, "id">) => {
      const id = `src-${hashId(s.url)}`;
      if (!sources.has(id)) sources.set(id, { id, ...s });
      if (!sourceIds.includes(id)) sourceIds.push(id);
    };
    for (const ref of r.refs) addSource({ ...ref, accessed: ref.accessed ?? null });
    if (r.wikipedia) {
      addSource({
        title: `${r.wikipedia} — Wikipedia`,
        publisher: "Wikipedia",
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(r.wikipedia.replace(/ /g, "_"))}`,
        type: "encyclopedia",
        accessed: r.verification.checked ?? null,
      });
    }
    if (r.wikidata) {
      addSource({
        title: `${r.name} (${r.wikidata}) — Wikidata`,
        publisher: "Wikidata",
        url: `https://www.wikidata.org/wiki/${r.wikidata}`,
        type: "database",
        accessed: r.verification.checked ?? null,
      });
    }

    const yearBasis = r.introductionYear ?? r.developmentPeriod?.start ?? null;
    weapons.push({
      id: r.slug,
      slug: r.slug,
      name: r.name,
      aliases: r.aliases,
      entityType: r.entityType,
      domain: cat?.domain ?? "firearms",
      categoryId: r.category,
      secondaryCategoryIds: r.secondaryCategories,
      countryIds: r.countries,
      historicalOrigin: r.historicalOrigin,
      manufacturers: r.manufacturers.map((m) => ({ manufacturerId: m.id, role: m.role })),
      designers: r.designers,
      classification: r.classification,
      cartridge: r.cartridge,
      developmentPeriod: r.developmentPeriod,
      introductionYear: r.introductionYear,
      status: r.status,
      description: r.description,
      historicalOverview: r.historicalOverview,
      variants: r.variants.map((v, i) => ({
        id: `${r.slug}--v${i + 1}`,
        weaponId: r.slug,
        name: v.name,
        note: v.note ?? null,
        linkedWeaponId: v.linkedSlug ?? null,
      })),
      familyId: r.family,
      relatedIds: r.related,
      disputed: r.disputed,
      featured: r.featured,
      wikipedia: r.wikipedia,
      wikidata: r.wikidata,
      sourceIds,
      verification: r.verification,
      era: eraForYear(yearBasis),
    });
  }

  const images: WeaponImage[] = [];
  for (const img of imagesIn) {
    if (!slugs.has(img.weaponId)) {
      errors.push(`image for unknown weapon "${img.weaponId}"`);
      continue;
    }
    images.push({ id: `img-${img.weaponId}`, source: "Wikimedia Commons", ...img });
  }
  dup("image weapon", images, (i) => i.weaponId);

  const models: Model3D[] = [];
  for (const m of modelsIn) {
    if (!slugs.has(m.weaponId)) {
      errors.push(`model ${m.id}: unknown weapon "${m.weaponId}"`);
      continue;
    }
    if (!m.verified) warnings.push(`model ${m.id}: not verified — it will not be shown`);
    models.push(m as Model3D);
  }

  return {
    snapshot: {
      categories: [...categories].sort((a, b) => a.order - b.order),
      countries: [...countries].sort((a, b) => a.name.localeCompare(b.name)),
      manufacturers: [...manufacturers].sort((a, b) => a.name.localeCompare(b.name)),
      weapons: weapons.sort((a, b) => a.name.localeCompare(b.name)),
      images,
      models,
      sources: [...sources.values()],
    },
    errors,
    warnings,
  };
}
