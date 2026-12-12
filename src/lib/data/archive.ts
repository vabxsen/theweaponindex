import type {
  ArchiveSnapshot,
  ArchiveStats,
  Category,
  Country,
  Domain,
  Manufacturer,
  Model3D,
  Source,
  Weapon,
  WeaponImage,
  WeaponSummary,
} from "./types";

function firstSentences(text: string, max = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  const match = clean.match(/^(.+?[.!?])(\s|$)/);
  let out = match ? match[1] : clean;
  if (out.length > max) out = out.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
  return out;
}

/**
 * Read model over a normalised snapshot. Pure and synchronous so it can be used by
 * server components, scripts and unit tests alike. All counts and statistics on the
 * site are derived here from actual records — nothing is hard-coded.
 */
export class Archive {
  readonly snapshot: ArchiveSnapshot;
  private weaponById: Map<string, Weapon>;
  private categoryById: Map<string, Category>;
  private countryById: Map<string, Country>;
  private countryBySlug: Map<string, Country>;
  private manufacturerById: Map<string, Manufacturer>;
  private manufacturerBySlug: Map<string, Manufacturer>;
  private imageByWeapon: Map<string, WeaponImage>;
  private modelsByWeapon: Map<string, Model3D[]>;
  private sourceById: Map<string, Source>;

  constructor(snapshot: ArchiveSnapshot) {
    this.snapshot = snapshot;
    this.weaponById = new Map(snapshot.weapons.map((w) => [w.id, w]));
    this.categoryById = new Map(snapshot.categories.map((c) => [c.id, c]));
    this.countryById = new Map(snapshot.countries.map((c) => [c.id, c]));
    this.countryBySlug = new Map(snapshot.countries.map((c) => [c.slug, c]));
    this.manufacturerById = new Map(snapshot.manufacturers.map((m) => [m.id, m]));
    this.manufacturerBySlug = new Map(snapshot.manufacturers.map((m) => [m.slug, m]));
    this.imageByWeapon = new Map(snapshot.images.map((i) => [i.weaponId, i]));
    this.sourceById = new Map(snapshot.sources.map((s) => [s.id, s]));
    this.modelsByWeapon = new Map();
    for (const m of snapshot.models) {
      if (!m.verified) continue; // unverified models are never shown
      const list = this.modelsByWeapon.get(m.weaponId) ?? [];
      list.push(m);
      this.modelsByWeapon.set(m.weaponId, list);
    }
  }

  // ── Lookups ────────────────────────────────────────────────
  get weapons() {
    return this.snapshot.weapons;
  }
  get categories() {
    return this.snapshot.categories;
  }
  weapon(slug: string) {
    return this.weaponById.get(slug) ?? null;
  }
  category(id: string) {
    return this.categoryById.get(id) ?? null;
  }
  country(id: string) {
    return this.countryById.get(id) ?? null;
  }
  countryFromSlug(slug: string) {
    return this.countryBySlug.get(slug) ?? null;
  }
  manufacturer(id: string) {
    return this.manufacturerById.get(id) ?? null;
  }
  manufacturerFromSlug(slug: string) {
    return this.manufacturerBySlug.get(slug) ?? null;
  }
  imageFor(weaponId: string) {
    return this.imageByWeapon.get(weaponId) ?? null;
  }
  modelsFor(weaponId: string) {
    return this.modelsByWeapon.get(weaponId) ?? [];
  }
  hasModel(weaponId: string) {
    return this.modelsFor(weaponId).length > 0;
  }
  sourcesFor(weapon: Weapon): Source[] {
    return weapon.sourceIds.map((id) => this.sourceById.get(id)).filter((s): s is Source => !!s);
  }
  categoriesIn(domain: Domain) {
    return this.categories.filter((c) => c.domain === domain);
  }

  // ── Collections ────────────────────────────────────────────
  weaponsInCategory(categoryId: string, includeSecondary = true) {
    return this.weapons.filter(
      (w) => w.categoryId === categoryId || (includeSecondary && w.secondaryCategoryIds.includes(categoryId)),
    );
  }
  weaponsInDomain(domain: Domain) {
    return this.weapons.filter((w) => w.domain === domain);
  }
  weaponsByCountry(countryId: string) {
    return this.weapons.filter((w) => w.countryIds.includes(countryId));
  }
  weaponsByManufacturer(manufacturerId: string) {
    return this.weapons.filter((w) => w.manufacturers.some((m) => m.manufacturerId === manufacturerId));
  }
  featured() {
    const list = this.weapons.filter((w) => w.featured);
    // Prefer records that have a genuine 3D model, then keep authored order by name.
    return [...list].sort((a, b) => Number(this.hasModel(b.id)) - Number(this.hasModel(a.id)));
  }

  /** Manufacturers headquartered in a country, plus any linked to that country's weapons. */
  manufacturersForCountry(countryId: string) {
    const ids = new Set<string>();
    for (const m of this.snapshot.manufacturers) if (m.countryId === countryId) ids.add(m.id);
    for (const w of this.weaponsByCountry(countryId)) for (const l of w.manufacturers) ids.add(l.manufacturerId);
    return [...ids]
      .map((id) => this.manufacturerById.get(id)!)
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Explicit relations, family membership and linked variants — de-duplicated. */
  related(weapon: Weapon): Weapon[] {
    const ids = new Set<string>(weapon.relatedIds);
    if (weapon.familyId) ids.add(weapon.familyId);
    for (const w of this.weapons) {
      if (w.familyId === weapon.id) ids.add(w.id);
      if (w.relatedIds.includes(weapon.id)) ids.add(w.id);
    }
    for (const v of weapon.variants) if (v.linkedWeaponId) ids.add(v.linkedWeaponId);
    ids.delete(weapon.id);
    return [...ids].map((id) => this.weaponById.get(id)!).filter(Boolean);
  }

  /** Previous / next record within the primary category, alphabetically. */
  neighbours(weapon: Weapon) {
    const list = this.weaponsInCategory(weapon.categoryId, false);
    const i = list.findIndex((w) => w.id === weapon.id);
    return {
      prev: i > 0 ? list[i - 1] : null,
      next: i >= 0 && i < list.length - 1 ? list[i + 1] : null,
    };
  }

  // ── Counts & statistics ────────────────────────────────────
  categoryCount(categoryId: string) {
    return this.weaponsInCategory(categoryId).length;
  }
  countryCount(countryId: string) {
    return this.weaponsByCountry(countryId).length;
  }
  manufacturerCount(manufacturerId: string) {
    return this.weaponsByManufacturer(manufacturerId).length;
  }
  /** Countries with at least one archived weapon, by descending record count. */
  representedCountries() {
    return this.snapshot.countries
      .map((c) => ({ country: c, count: this.countryCount(c.id) }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count || a.country.name.localeCompare(b.country.name));
  }
  /** Manufacturers linked to at least one archived weapon. */
  representedManufacturers() {
    return this.snapshot.manufacturers
      .map((m) => ({ manufacturer: m, count: this.manufacturerCount(m.id) }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count || a.manufacturer.name.localeCompare(b.manufacturer.name));
  }

  stats(): ArchiveStats {
    const ws = this.weapons;
    return {
      weapons: ws.length,
      countries: this.representedCountries().length,
      manufacturers: this.representedManufacturers().length,
      categories: this.categories.filter((c) => this.categoryCount(c.id) > 0).length,
      models: ws.filter((w) => this.hasModel(w.id)).length,
      firearms: ws.filter((w) => w.domain === "firearms").length,
      missiles: ws.filter((w) => w.domain === "missiles").length,
      verified: ws.filter((w) => w.verification.status === "verified").length,
      partial: ws.filter((w) => w.verification.status === "partial").length,
      needsVerification: ws.filter((w) => w.verification.status === "needs-verification").length,
    };
  }

  // ── Client-facing summaries ────────────────────────────────
  summary(w: Weapon): WeaponSummary {
    const img = this.imageFor(w.id);
    const mans = w.manufacturers.map((l) => this.manufacturerById.get(l.manufacturerId)).filter(Boolean) as Manufacturer[];
    return {
      id: w.id,
      slug: w.slug,
      name: w.name,
      aliases: w.aliases,
      entityType: w.entityType,
      domain: w.domain,
      categoryId: w.categoryId,
      categoryName: this.category(w.categoryId)?.name ?? w.categoryId,
      secondaryCategoryIds: w.secondaryCategoryIds,
      countryIds: w.countryIds,
      countryNames: w.countryIds.map((id) => this.country(id)?.name ?? id),
      manufacturerIds: [...new Set(mans.map((m) => m.id))],
      manufacturerNames: [...new Set(mans.map((m) => m.name))],
      classification: w.classification,
      cartridge: w.cartridge,
      introductionYear: w.introductionYear,
      developmentStart: w.developmentPeriod?.start ?? null,
      developmentEnd: w.developmentPeriod?.end ?? null,
      era: w.era,
      status: w.status,
      verification: w.verification.status,
      hasModel: this.hasModel(w.id),
      image: img ? { url: img.url, width: img.width, height: img.height, alt: img.alt, backdrop: img.backdrop } : null,
      historicalOrigin: w.historicalOrigin,
      context: firstSentences(w.historicalOverview),
      disputed: w.disputed,
      sourceCount: w.sourceIds.length,
    };
  }

  summaries(list: Weapon[] = this.weapons): WeaponSummary[] {
    return list.map((w) => this.summary(w));
  }
}
