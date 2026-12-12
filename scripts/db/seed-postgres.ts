/**
 * npm run db:seed — loads the validated JSON seed into PostgreSQL / Supabase.
 *
 * Applies db/schema.sql (idempotent), then replaces every table's contents in a
 * single transaction, so a failed run leaves the database unchanged.
 * Connection: DATABASE_URL or POSTGRES_URL (from the environment or .env.local).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";
import { normalizeSeed } from "../../src/lib/data/normalize";
import { ROOT, loadRawSeed } from "../lib/seed-files";

const envFile = join(ROOT, ".env.local");
if (existsSync(envFile)) {
  try {
    process.loadEnvFile(envFile);
  } catch {
    /* ignore */
  }
}
const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
if (!connectionString) {
  console.error("✖ Set DATABASE_URL (or POSTGRES_URL) — e.g. your Supabase connection string — in .env.local or the environment.");
  process.exit(1);
}

const { snapshot, errors } = normalizeSeed(loadRawSeed());
if (errors.length) {
  console.error(`✖ Seed data has ${errors.length} error(s); run npm run validate first.`);
  process.exit(1);
}

const client = new pg.Client({
  connectionString,
  ssl: /localhost|127\.0\.0\.1/.test(connectionString) ? undefined : { rejectUnauthorized: false },
});
await client.connect();

async function insert(table: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  // Batch to stay well below the 65k parameter limit.
  const size = Math.max(1, Math.floor(30000 / cols.length));
  for (let i = 0; i < rows.length; i += size) {
    const batch = rows.slice(i, i + size);
    const values: unknown[] = [];
    const tuples = batch.map((r) => `(${cols.map((c) => (values.push(r[c]), `$${values.length}`)).join(", ")})`);
    await client.query(`INSERT INTO ${table} (${cols.join(", ")}) VALUES ${tuples.join(", ")}`, values);
  }
}

// The schema file is idempotent and carries its own BEGIN/COMMIT, so apply it
// before (not inside) the data transaction below.
try {
  await client.query(readFileSync(join(ROOT, "db", "schema.sql"), "utf8"));
} catch (e) {
  console.error("✖ Applying db/schema.sql failed:", (e as Error).message);
  await client.end();
  process.exit(1);
}

try {
  await client.query("BEGIN");
  await client.query(
    "TRUNCATE weapon_sources, weapon_relations, weapon_variants, weapon_manufacturers, weapon_countries, weapon_categories, weapon_aliases, images, models_3d, sources, weapons, manufacturers, countries, categories CASCADE",
  );
  await client.query("SET CONSTRAINTS ALL DEFERRED");

  await insert("categories", snapshot.categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, short_name: c.shortName, domain: c.domain, code: c.code, accent: c.accent, icon: c.icon, description: c.description, sort_order: c.order })));
  await insert("countries", snapshot.countries.map((c) => ({ id: c.id, slug: c.slug, name: c.name, iso2: c.iso2, region: c.region, lat: c.lat, lng: c.lng, overview: c.overview })));
  await insert(
    "manufacturers",
    snapshot.manufacturers.map((m) => ({ id: m.id, slug: m.slug, name: m.name, aliases: m.aliases, related_organizations: m.relatedOrganizations, country_id: m.countryId, type: m.type, founded: m.founded, overview: m.overview, website: m.website })),
  );
  await insert("sources", snapshot.sources.map((s) => ({ id: s.id, title: s.title, publisher: s.publisher, url: s.url, type: s.type, accessed: s.accessed })));
  await insert(
    "weapons",
    snapshot.weapons.map((w) => ({
      id: w.id,
      slug: w.slug,
      name: w.name,
      entity_type: w.entityType,
      category_id: w.categoryId,
      historical_origin: w.historicalOrigin,
      designers: w.designers,
      classification: w.classification,
      cartridge: w.cartridge,
      development_start: w.developmentPeriod?.start ?? null,
      development_end: w.developmentPeriod?.end ?? null,
      introduction_year: w.introductionYear,
      status: w.status,
      description: w.description,
      historical_overview: w.historicalOverview,
      family_id: w.familyId,
      disputed: JSON.stringify(w.disputed),
      featured: w.featured,
      wikipedia: w.wikipedia,
      wikidata: w.wikidata,
      verification_status: w.verification.status,
      verification_method: w.verification.method,
      verification_checked: w.verification.checked,
      verification_matched: w.verification.matched,
      verification_notes: w.verification.notes,
    })),
  );
  await insert("weapon_aliases", snapshot.weapons.flatMap((w) => [...new Set(w.aliases)].map((alias) => ({ weapon_id: w.id, alias }))));
  await insert("weapon_categories", snapshot.weapons.flatMap((w) => w.secondaryCategoryIds.map((category_id) => ({ weapon_id: w.id, category_id }))));
  await insert("weapon_countries", snapshot.weapons.flatMap((w) => w.countryIds.map((country_id, position) => ({ weapon_id: w.id, country_id, position }))));
  await insert("weapon_manufacturers", snapshot.weapons.flatMap((w) => w.manufacturers.map((l, position) => ({ weapon_id: w.id, manufacturer_id: l.manufacturerId, role: l.role, position }))));
  await insert("weapon_variants", snapshot.weapons.flatMap((w) => w.variants.map((v, position) => ({ id: v.id, weapon_id: w.id, name: v.name, note: v.note, linked_weapon_id: v.linkedWeaponId, position }))));
  await insert("weapon_relations", snapshot.weapons.flatMap((w) => [...new Set(w.relatedIds)].filter((r) => r !== w.id).map((related_weapon_id) => ({ weapon_id: w.id, related_weapon_id }))));
  await insert("weapon_sources", snapshot.weapons.flatMap((w) => [...new Set(w.sourceIds)].map((source_id, position) => ({ weapon_id: w.id, source_id, position }))));
  await insert(
    "images",
    snapshot.images.map((i) => ({
      id: i.id,
      weapon_id: i.weaponId,
      url: i.url,
      width: i.width,
      height: i.height,
      file_page: i.filePage,
      file_name: i.fileName,
      creator: i.creator,
      license: i.license,
      license_url: i.licenseUrl,
      attribution_required: i.attributionRequired,
      credit: i.credit,
      description: i.description,
      alt: i.alt,
      source: i.source,
      reviewed: i.reviewed,
      backdrop: i.backdrop,
    })),
  );
  await insert(
    "models_3d",
    snapshot.models.map((m) => ({
      id: m.id,
      weapon_id: m.weaponId,
      url: m.url,
      format: m.format,
      title: m.title,
      source: m.source,
      source_url: m.sourceUrl,
      source_uid: m.sourceUid,
      creator: m.creator,
      creator_url: m.creatorUrl,
      license: m.license,
      license_url: m.licenseUrl,
      attribution: m.attribution,
      modifications: m.modifications,
      file_size_bytes: m.fileSizeBytes,
      verified: m.verified,
      verification_notes: m.verificationNotes,
      added_at: m.addedAt,
      presets: JSON.stringify(m.presets),
    })),
  );
  await client.query("COMMIT");
  console.log(
    `✔ Seeded ${snapshot.weapons.length} weapons, ${snapshot.manufacturers.length} manufacturers, ${snapshot.countries.length} countries, ${snapshot.sources.length} sources, ${snapshot.images.length} images, ${snapshot.models.length} models.`,
  );
  console.log("Set DATA_SOURCE=postgres to serve the site from the database.");
} catch (e) {
  await client.query("ROLLBACK");
  console.error("✖ Seeding failed and was rolled back:", (e as Error).message);
  process.exitCode = 1;
} finally {
  await client.end();
}
