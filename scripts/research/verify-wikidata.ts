/**
 * npm run research:verify
 *
 * Cross-checks each record's core facts against Wikidata and writes the result
 * into the record's `verification` block, plus a full report in
 * data/reports/verification.json.
 *
 *   country       record countries  vs  P495 country of origin (historical states mapped to successors)
 *   manufacturer  record makers      vs  P176 manufacturer (name / alias matching)
 *   year          introductionYear   vs  P729 service entry (±1 year), else P571 inception
 *
 * Status rule (shown on the About page):
 *   verified            country matches, ≥2 fields match, no mismatches, and at least
 *                       one independent (non-Wikipedia/Wikidata) reference is cited
 *   partial             at least one field matches Wikidata
 *   needs-verification  nothing could be matched
 *
 * Mismatches are never "fixed" automatically: they are reported for an editor to
 * reconcile by correcting the record or documenting the field under `disputed`.
 */
import { join } from "node:path";
import { mkdirSync } from "node:fs";
import { REPORTS_DIR, SEED_DIR, readJson, weaponFiles, writeJson } from "../lib/seed-files";
import { WIKIDATA_API, apiGet, chunk } from "../lib/wiki";

type Rec = Record<string, unknown> & {
  slug: string;
  name: string;
  wikidata?: string | null;
  countries: string[];
  manufacturers?: { id: string }[];
  introductionYear?: number | null;
  developmentPeriod?: { start: number | null; end: number | null } | null;
  refs?: unknown[];
  disputed?: Record<string, string>;
};
type Claim = { rank: string; mainsnak: { datavalue?: { value: { id?: string; time?: string } } } };
type Entity = {
  id: string;
  missing?: string;
  labels?: Record<string, { value: string }>;
  aliases?: Record<string, { value: string }[]>;
  claims?: Record<string, Claim[]>;
};

/** Historical states → modern ISO 3166-1 alpha-2 successor used by the archive. */
const HISTORICAL: Record<string, string> = {
  Q15180: "RU", // Soviet Union
  Q34266: "RU", // Russian Empire
  Q2184: "RU", // Russian SFSR
  Q7318: "DE", // Nazi Germany
  Q43287: "DE", // German Empire
  Q41304: "DE", // Weimar Republic
  Q713750: "DE", // West Germany
  Q16957: "DE", // East Germany
  Q33946: "CZ", // Czechoslovakia
  Q172579: "IT", // Kingdom of Italy
  Q188712: "JP", // Empire of Japan
  Q174193: "GB", // UK of Great Britain and Ireland
  Q161885: "GB", // Kingdom of Great Britain
  Q28513: "AT", // Austria-Hungary
};

const MANUFACTURER_STOPWORDS = /\b(inc|incorporated|gmbh|ltd|limited|co|company|corp|corporation|spa|s p a|sa|ag|plc|group|jsc|oao|pao|ao|llc|nv|ab|as|asa|oy|oyj|kg|the|and|of|systems|defence|defense|industries|international|holding|holdings)\b/g;
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(MANUFACTURER_STOPWORDS, " ")
    .replace(/\s+/g, " ")
    .trim();

const today = new Date().toISOString().slice(0, 10);
const files = weaponFiles().map((path) => ({ path, records: readJson<Rec[]>(path) }));
const all = files.flatMap((f) => f.records);
const countriesSeed = readJson<{ id: string; iso2: string }[]>(join(SEED_DIR, "countries.json"));
const manufacturersSeed = readJson<{ id: string; name: string; aliases?: string[]; relatedOrganizations?: string[] }[]>(join(SEED_DIR, "manufacturers.json"));
const makerNames = new Map(manufacturersSeed.map((m) => [m.id, [m.name, ...(m.aliases ?? []), ...(m.relatedOrganizations ?? [])].map(norm).filter(Boolean)]));
const isoToId = new Map(countriesSeed.map((c) => [c.iso2, c.id]));

async function getEntities(ids: string[], props: string): Promise<Map<string, Entity>> {
  const out = new Map<string, Entity>();
  for (const batch of chunk([...new Set(ids)], 50)) {
    const res = await apiGet<{ entities: Record<string, Entity> }>(WIKIDATA_API, {
      action: "wbgetentities",
      ids: batch.join("|"),
      props,
      languages: "en",
    });
    for (const [id, e] of Object.entries(res.entities)) out.set(id, e);
  }
  return out;
}

const claimItems = (e: Entity | undefined, p: string) =>
  (e?.claims?.[p] ?? []).filter((c) => c.rank !== "deprecated").map((c) => c.mainsnak.datavalue?.value.id).filter(Boolean) as string[];
const claimYears = (e: Entity | undefined, p: string) =>
  (e?.claims?.[p] ?? [])
    .filter((c) => c.rank !== "deprecated")
    .map((c) => c.mainsnak.datavalue?.value.time)
    .filter(Boolean)
    .map((t) => parseInt(t!.slice(1, 5), 10))
    .filter((y) => Number.isFinite(y) && y > 1000);

const withQid = all.filter((r) => r.wikidata);
const entities = await getEntities(withQid.map((r) => r.wikidata!), "claims");

const linkedIds = withQid.flatMap((r) => [...claimItems(entities.get(r.wikidata!), "P495"), ...claimItems(entities.get(r.wikidata!), "P176")]);
const linked = await getEntities(linkedIds, "labels|aliases|claims");
const label = (id: string) => linked.get(id)?.labels?.en?.value ?? id;
const isoOf = (id: string): string | null => {
  if (HISTORICAL[id]) return HISTORICAL[id];
  const iso = (linked.get(id)?.claims?.P297 ?? [])[0]?.mainsnak.datavalue?.value as unknown as string | undefined;
  return typeof iso === "string" ? iso : null;
};

type FieldResult = { field: string; result: "match" | "mismatch" | "no-data" | "inconclusive"; detail: string };
const rows: { slug: string; qid: string | null; status: string; fields: FieldResult[]; independentRefs: number }[] = [];
const suggestions: string[] = [];

for (const rec of all) {
  const e = rec.wikidata ? entities.get(rec.wikidata) : undefined;
  const fields: FieldResult[] = [];
  const independentRefs = rec.refs?.length ?? 0;

  if (!e || e.missing !== undefined) {
    rows.push({ slug: rec.slug, qid: rec.wikidata ?? null, status: "needs-verification", fields, independentRefs });
    continue;
  }

  // Country of origin
  const wdCountries = claimItems(e, "P495");
  const wdIds = [...new Set(wdCountries.map(isoOf).filter(Boolean).map((iso) => isoToId.get(iso!) ?? iso!.toLowerCase()))];
  if (!wdCountries.length) fields.push({ field: "country", result: "no-data", detail: "Wikidata has no P495" });
  else if (wdIds.some((c) => rec.countries.includes(c)))
    fields.push({ field: "country", result: "match", detail: wdCountries.map(label).join(", ") });
  else fields.push({ field: "country", result: "mismatch", detail: `Wikidata: ${wdCountries.map(label).join(", ")} · record: ${rec.countries.join(", ")}` });

  // Manufacturer
  const wdMakers = claimItems(e, "P176");
  const ours = (rec.manufacturers ?? []).flatMap((m) => makerNames.get(m.id) ?? []);
  if (!wdMakers.length || !ours.length)
    fields.push({ field: "manufacturer", result: "no-data", detail: !wdMakers.length ? "Wikidata has no P176" : "record has no manufacturer" });
  else {
    const theirs = wdMakers.flatMap((id) => [label(id), ...(linked.get(id)?.aliases?.en ?? []).map((a) => a.value)]).map(norm).filter(Boolean);
    const hit = theirs.some((t) => ours.some((o) => t === o || (o.length > 3 && t.includes(o)) || (t.length > 3 && o.includes(t))));
    fields.push({
      field: "manufacturer",
      result: hit ? "match" : "mismatch",
      detail: `Wikidata: ${wdMakers.map(label).join(", ")}`,
    });
  }

  // Year
  const service = claimYears(e, "P729");
  const inception = claimYears(e, "P571");
  const intro = rec.introductionYear ?? null;
  const devStart = rec.developmentPeriod?.start ?? null;
  if (service.length && intro != null) {
    const close = service.some((y) => Math.abs(y - intro) <= 1);
    fields.push({ field: "year", result: close ? "match" : "mismatch", detail: `P729 ${service.join("/")} · record ${intro}` });
  } else if (service.length && intro == null) {
    fields.push({ field: "year", result: "no-data", detail: `record has no introduction year; Wikidata P729 ${service.join("/")}` });
    suggestions.push(`${rec.slug}: Wikidata service entry ${service.join("/")}`);
  } else if (inception.length && (intro != null || devStart != null)) {
    const close = inception.some((y) => [intro, devStart].some((r) => r != null && Math.abs(y - r) <= 1));
    fields.push({ field: "year", result: close ? "match" : "inconclusive", detail: `P571 ${inception.join("/")} · record ${intro ?? "—"} / dev ${devStart ?? "—"}` });
  } else fields.push({ field: "year", result: "no-data", detail: "no comparable year" });

  const matched = fields.filter((f) => f.result === "match").map((f) => f.field);
  const mismatched = fields.filter((f) => f.result === "mismatch").map((f) => f.field);
  const disputedOk = mismatched.every((f) => rec.disputed && Object.keys(rec.disputed).some((k) => k.startsWith(f)));
  let status = "needs-verification";
  if (matched.includes("country") && matched.length >= 2 && (mismatched.length === 0 || disputedOk) && independentRefs > 0) status = "verified";
  else if (matched.length > 0) status = "partial";

  rows.push({ slug: rec.slug, qid: rec.wikidata!, status, fields, independentRefs });

  const notes = [
    ...fields.filter((f) => f.result === "mismatch").map((f) => `${f.field} differs from Wikidata (${f.detail})`),
    independentRefs === 0 ? "no independent (non-Wikipedia/Wikidata) reference yet" : null,
  ].filter(Boolean);

  const verification = {
    status,
    method: "Automated cross-check against Wikidata (country of origin P495, manufacturer P176, service entry P729 / inception P571) plus cited references",
    checked: today,
    matched,
    notes: notes.length ? notes.join("; ") : null,
  };
  delete rec.verification;
  rec.verification = verification;
}

for (const f of files) writeJson(f.path, f.records);
mkdirSync(REPORTS_DIR, { recursive: true });
const summary = {
  verified: rows.filter((r) => r.status === "verified").length,
  partial: rows.filter((r) => r.status === "partial").length,
  needsVerification: rows.filter((r) => r.status === "needs-verification").length,
};
writeJson(join(REPORTS_DIR, "verification.json"), { generatedAt: new Date().toISOString(), summary, suggestions, rows });

console.log(`verified ${summary.verified} · partial ${summary.partial} · needs verification ${summary.needsVerification}`);
const mism = rows.flatMap((r) => r.fields.filter((f) => f.result === "mismatch").map((f) => `${r.slug} [${f.field}] ${f.detail}`));
if (mism.length) console.log(`\nmismatches (${mism.length}):\n  ${mism.join("\n  ")}`);
const inc = rows.flatMap((r) => r.fields.filter((f) => f.result === "inconclusive").map((f) => `${r.slug} ${f.detail}`));
if (inc.length) console.log(`\ninconclusive years (${inc.length}):\n  ${inc.join("\n  ")}`);
if (suggestions.length) console.log(`\nsuggestions (${suggestions.length}):\n  ${suggestions.join("\n  ")}`);
const none = rows.filter((r) => r.status === "needs-verification").map((r) => r.slug);
if (none.length) console.log(`\nneeds verification (${none.length}): ${none.join(", ")}`);
