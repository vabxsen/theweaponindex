import type { ArchiveSnapshot, Weapon } from "../types";
import { eraForYear } from "../normalize";

/**
 * PostgreSQL / Supabase adapter. Enabled with DATA_SOURCE=postgres and a
 * DATABASE_URL (or POSTGRES_URL, as injected by Vercel Marketplace integrations).
 * Loads the normalised tables from db/schema.sql into the same snapshot shape the
 * JSON adapter produces, so every page works unchanged.
 */
export async function loadPostgresSnapshot(): Promise<ArchiveSnapshot> {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error("DATA_SOURCE=postgres but neither DATABASE_URL nor POSTGRES_URL is set.");
  }
  // Resolved by Node at runtime rather than bundled: pg is only needed in Postgres mode, and
  // keeping it out of the bundle graph avoids bundler externals entirely.
  const pgModule = "pg";
  const { Pool } = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ pgModule)) as typeof import("pg");
  const pool = new Pool({
    connectionString,
    max: 2,
    ssl: /localhost|127\.0\.0\.1/.test(connectionString) ? undefined : { rejectUnauthorized: false },
  });

  try {
    const q = async <T>(sql: string) => (await pool.query(sql)).rows as T[];
    type Row = Record<string, unknown>;
    const [categories, countries, manufacturers, weapons, aliases, secCats, wCountries, wMfrs, variants, relations, sources, wSources, images, models] =
      await Promise.all([
        q<Row>("select * from categories order by sort_order"),
        q<Row>("select * from countries order by name"),
        q<Row>("select * from manufacturers order by name"),
        q<Row>("select * from weapons order by name"),
        q<Row>("select * from weapon_aliases"),
        q<Row>("select * from weapon_categories"),
        q<Row>("select * from weapon_countries order by position"),
        q<Row>("select * from weapon_manufacturers order by position"),
        q<Row>("select * from weapon_variants order by position"),
        q<Row>("select * from weapon_relations"),
        q<Row>("select * from sources"),
        q<Row>("select * from weapon_sources order by position"),
        q<Row>("select * from images"),
        q<Row>("select * from models_3d"),
      ]);

    const group = (rows: Row[], key = "weapon_id") => {
      const m = new Map<string, Row[]>();
      for (const r of rows) {
        const k = r[key] as string;
        m.set(k, [...(m.get(k) ?? []), r]);
      }
      return m;
    };
    const aliasMap = group(aliases);
    const secMap = group(secCats);
    const countryMap = group(wCountries);
    const mfrMap = group(wMfrs);
    const variantMap = group(variants);
    const relMap = group(relations);
    const srcMap = group(wSources);
    const catDomain = new Map(categories.map((c) => [c.id as string, c.domain as Weapon["domain"]]));
    const str = (v: unknown) => (v == null ? null : String(v));
    const num = (v: unknown) => (v == null ? null : Number(v));

    return {
      categories: categories.map((c) => ({
        id: c.id as string,
        slug: c.slug as string,
        name: c.name as string,
        shortName: c.short_name as string,
        domain: c.domain as Weapon["domain"],
        code: c.code as string,
        accent: c.accent as string,
        icon: c.icon as string,
        description: c.description as string,
        order: c.sort_order as number,
      })),
      countries: countries.map((c) => ({
        id: String(c.id).trim(),
        slug: c.slug as string,
        name: c.name as string,
        iso2: String(c.iso2).trim(),
        region: c.region as string,
        lat: Number(c.lat),
        lng: Number(c.lng),
        overview: c.overview as string,
      })),
      manufacturers: manufacturers.map((m) => ({
        id: m.id as string,
        slug: m.slug as string,
        name: m.name as string,
        aliases: (m.aliases as string[]) ?? [],
        relatedOrganizations: (m.related_organizations as string[]) ?? [],
        countryId: String(m.country_id).trim(),
        type: m.type as never,
        founded: num(m.founded),
        overview: m.overview as string,
        website: str(m.website),
      })),
      weapons: weapons.map((w) => {
        const id = w.id as string;
        const start = num(w.development_start);
        const end = num(w.development_end);
        const intro = num(w.introduction_year);
        return {
          id,
          slug: w.slug as string,
          name: w.name as string,
          aliases: (aliasMap.get(id) ?? []).map((a) => a.alias as string),
          entityType: w.entity_type as Weapon["entityType"],
          domain: catDomain.get(w.category_id as string) ?? "firearms",
          categoryId: w.category_id as string,
          secondaryCategoryIds: (secMap.get(id) ?? []).map((r) => r.category_id as string),
          countryIds: (countryMap.get(id) ?? []).map((r) => String(r.country_id).trim()),
          historicalOrigin: str(w.historical_origin),
          manufacturers: (mfrMap.get(id) ?? []).map((r) => ({
            manufacturerId: r.manufacturer_id as string,
            role: r.role as Weapon["manufacturers"][number]["role"],
          })),
          designers: (w.designers as string[]) ?? [],
          classification: w.classification as string,
          cartridge: str(w.cartridge),
          developmentPeriod: start == null && end == null ? null : { start, end },
          introductionYear: intro,
          status: (w.status as Weapon["status"]) ?? null,
          description: w.description as string,
          historicalOverview: w.historical_overview as string,
          variants: (variantMap.get(id) ?? []).map((v) => ({
            id: v.id as string,
            weaponId: id,
            name: v.name as string,
            note: str(v.note),
            linkedWeaponId: str(v.linked_weapon_id),
          })),
          familyId: str(w.family_id),
          relatedIds: (relMap.get(id) ?? []).map((r) => r.related_weapon_id as string),
          disputed: (w.disputed as Record<string, string>) ?? {},
          featured: Boolean(w.featured),
          wikipedia: str(w.wikipedia),
          wikidata: str(w.wikidata),
          sourceIds: (srcMap.get(id) ?? []).map((r) => r.source_id as string),
          verification: {
            status: w.verification_status as Weapon["verification"]["status"],
            method: (w.verification_method as string) ?? "",
            checked: w.verification_checked ? new Date(w.verification_checked as string).toISOString().slice(0, 10) : null,
            matched: (w.verification_matched as string[]) ?? [],
            notes: str(w.verification_notes),
          },
          era: eraForYear(intro ?? start),
        } satisfies Weapon;
      }),
      images: images.map((i) => ({
        id: i.id as string,
        weaponId: i.weapon_id as string,
        url: i.url as string,
        width: Number(i.width),
        height: Number(i.height),
        filePage: i.file_page as string,
        fileName: i.file_name as string,
        creator: i.creator as string,
        license: i.license as string,
        licenseUrl: str(i.license_url),
        attributionRequired: Boolean(i.attribution_required),
        credit: str(i.credit),
        description: str(i.description),
        alt: i.alt as string,
        source: "Wikimedia Commons" as const,
        reviewed: Boolean(i.reviewed),
        backdrop: i.backdrop === "plain" ? ("plain" as const) : ("scene" as const),
      })),
      models: models.map((m) => ({
        id: m.id as string,
        weaponId: m.weapon_id as string,
        url: m.url as string,
        format: m.format as "glb" | "gltf",
        title: m.title as string,
        source: m.source as string,
        sourceUrl: m.source_url as string,
        sourceUid: str(m.source_uid),
        creator: m.creator as string,
        creatorUrl: str(m.creator_url),
        license: m.license as string,
        licenseUrl: m.license_url as string,
        attribution: m.attribution as string,
        modifications: str(m.modifications),
        fileSizeBytes: Number(m.file_size_bytes),
        verified: Boolean(m.verified),
        verificationNotes: m.verification_notes as string,
        addedAt: new Date(m.added_at as string).toISOString().slice(0, 10),
        presets: (m.presets as object) ?? {},
      })),
      sources: sources.map((s) => ({
        id: s.id as string,
        title: s.title as string,
        publisher: s.publisher as string,
        url: s.url as string,
        type: s.type as never,
        accessed: s.accessed ? new Date(s.accessed as string).toISOString().slice(0, 10) : null,
      })),
    };
  } finally {
    await pool.end();
  }
}
