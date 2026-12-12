import { z } from "zod";

/**
 * Zod schemas for the authored seed files in data/seed/.
 * These are the single source of truth for what a valid record looks like and are
 * used both at runtime (JSON adapter) and by scripts/validate-data.ts.
 */

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "must be a kebab-case slug");
const year = z.number().int().min(1800).max(2100);

export const domainSchema = z.enum(["firearms", "missiles"]);
export const entityTypeSchema = z.enum(["weapon", "variant", "family", "system"]);
export const statusSchema = z.enum(["in-service", "limited-service", "retired", "in-development", "cancelled"]);
export const verificationStatusSchema = z.enum(["verified", "partial", "needs-verification"]);
export const roleSchema = z.enum(["designer", "manufacturer", "developer", "licensed-producer"]);
export const sourceTypeSchema = z.enum([
  "official",
  "government",
  "manufacturer",
  "encyclopedia",
  "database",
  "archive",
  "publication",
]);

export const categorySchema = z.object({
  id: slug,
  slug,
  name: z.string().min(2),
  shortName: z.string().min(2),
  domain: domainSchema,
  code: z.string().min(2).max(5),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  icon: z.string(),
  description: z.string().min(20),
  order: z.number().int(),
});

export const countrySchema = z.object({
  id: z.string().regex(/^[a-z]{2}$/),
  slug,
  name: z.string(),
  iso2: z.string().regex(/^[A-Z]{2}$/),
  region: z.string(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  overview: z.string().min(40),
});

export const manufacturerSchema = z.object({
  id: slug,
  slug,
  name: z.string(),
  aliases: z.array(z.string()).default([]),
  /** Parent, predecessor, successor or constituent organisations (corporate lineage). */
  relatedOrganizations: z.array(z.string()).default([]),
  countryId: z.string().regex(/^[a-z]{2}$/),
  type: z.enum(["company", "state-enterprise", "government-agency", "joint-venture", "consortium", "arsenal"]),
  founded: z.number().int().min(1400).max(2100).nullable().default(null),
  overview: z.string().min(30),
  website: z.url().nullable().default(null),
});

export const refSchema = z.object({
  title: z.string().min(3),
  publisher: z.string().min(2),
  url: z.url(),
  type: sourceTypeSchema,
  accessed: z.string().nullable().optional(),
});

export const verificationSchema = z.object({
  status: verificationStatusSchema,
  method: z.string(),
  checked: z.string().nullable().default(null),
  matched: z.array(z.string()).default([]),
  notes: z.string().nullable().default(null),
});

export const weaponRecordSchema = z.object({
  slug,
  name: z.string().min(2),
  aliases: z.array(z.string()).default([]),
  entityType: entityTypeSchema.default("weapon"),
  category: slug,
  secondaryCategories: z.array(slug).default([]),
  countries: z.array(z.string().regex(/^[a-z]{2}$/)).min(1),
  historicalOrigin: z.string().nullable().default(null),
  manufacturers: z.array(z.object({ id: slug, role: roleSchema })).default([]),
  designers: z.array(z.string()).default([]),
  classification: z.string().min(3),
  cartridge: z.string().nullable().default(null),
  developmentPeriod: z
    .object({ start: year.nullable(), end: year.nullable() })
    .nullable()
    .default(null),
  introductionYear: year.nullable().default(null),
  status: statusSchema.nullable().default(null),
  description: z.string().min(60),
  historicalOverview: z.string().min(80),
  variants: z
    .array(z.object({ name: z.string(), note: z.string().nullable().optional(), linkedSlug: slug.nullable().optional() }))
    .default([]),
  family: slug.nullable().default(null),
  related: z.array(slug).default([]),
  disputed: z.record(z.string(), z.string()).default({}),
  featured: z.boolean().default(false),
  wikipedia: z.string().nullable().default(null),
  wikidata: z.string().regex(/^Q\d+$/).nullable().default(null),
  refs: z.array(refSchema).default([]),
  verification: verificationSchema.default({
    status: "needs-verification",
    method: "Not yet cross-checked",
    checked: null,
    matched: [],
    notes: null,
  }),
});

export const imageSchema = z.object({
  weaponId: slug,
  url: z.url(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  filePage: z.url(),
  fileName: z.string(),
  creator: z.string(),
  license: z.string(),
  licenseUrl: z.url().nullable(),
  attributionRequired: z.boolean(),
  credit: z.string().nullable(),
  description: z.string().nullable(),
  alt: z.string(),
  reviewed: z.boolean().default(false),
  /** "plain": white studio backdrop (blended onto light panels); "scene": shown full-bleed. */
  backdrop: z.enum(["plain", "scene"]).default("scene"),
});

/** Licences under which a 3D model may be self-hosted by the archive. */
export const ALLOWED_MODEL_LICENSES = ["CC0-1.0", "CC-BY-4.0", "CC-BY-3.0", "CC-BY-SA-4.0", "CC-BY-SA-3.0"] as const;

export const modelSchema = z.object({
  id: slug,
  weaponId: slug,
  url: z.string().regex(/^(\/models\/.+\.glb|https:\/\/.+\.glb)$/),
  format: z.enum(["glb", "gltf"]),
  title: z.string(),
  source: z.string(),
  sourceUrl: z.url(),
  sourceUid: z.string().nullable().default(null),
  creator: z.string(),
  creatorUrl: z.url().nullable().default(null),
  license: z.enum(ALLOWED_MODEL_LICENSES),
  licenseUrl: z.url(),
  attribution: z.string(),
  modifications: z.string().nullable().default(null),
  fileSizeBytes: z.number().int().positive(),
  verified: z.boolean(),
  verificationNotes: z.string(),
  addedAt: z.string(),
  presets: z
    .object({
      rotation: z.tuple([z.number(), z.number(), z.number()]).optional(),
      azimuth: z.number().optional(),
      polar: z.number().optional(),
    })
    .default({}),
});

export type CategoryInput = z.infer<typeof categorySchema>;
export type CountryInput = z.infer<typeof countrySchema>;
export type ManufacturerInput = z.infer<typeof manufacturerSchema>;
export type WeaponRecordInput = z.infer<typeof weaponRecordSchema>;
export type ImageInput = z.infer<typeof imageSchema>;
export type ModelInput = z.infer<typeof modelSchema>;
