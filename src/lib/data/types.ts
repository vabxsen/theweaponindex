/**
 * Domain types for THE WEAPON INDEX.
 *
 * Seed files are authored in a convenient nested form (see schema.ts); adapters
 * normalise them into these entity types, mirroring the SQL schema in db/schema.sql.
 */

export type Domain = "firearms" | "missiles";

/** weapon = individual design · variant = sub-model · family = group of related missiles/arms · system = complete weapon system (launcher, radar, missiles). */
export type EntityType = "weapon" | "variant" | "family" | "system";

export type OperationalStatus =
  | "in-service"
  | "limited-service"
  | "retired"
  | "in-development"
  | "cancelled";

export type VerificationStatus = "verified" | "partial" | "needs-verification";

export type ManufacturerRole = "designer" | "manufacturer" | "developer" | "licensed-producer";

export type SourceType =
  | "official"
  | "government"
  | "manufacturer"
  | "encyclopedia"
  | "database"
  | "archive"
  | "publication";

export type EraId = "pre-1945" | "1945-1969" | "1970-1989" | "1990-2009" | "2010-present" | "unknown";

export interface Category {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  domain: Domain;
  code: string;
  accent: string;
  icon: string;
  description: string;
  order: number;
}

export interface Country {
  id: string; // ISO 3166-1 alpha-2, lower-case
  slug: string;
  name: string;
  iso2: string;
  region: string;
  lat: number;
  lng: number;
  overview: string;
}

export interface Manufacturer {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  /** Parent, predecessor, successor or constituent organisations (corporate lineage). */
  relatedOrganizations: string[];
  countryId: string;
  type: "company" | "state-enterprise" | "government-agency" | "joint-venture" | "consortium" | "arsenal";
  founded: number | null;
  overview: string;
  website: string | null;
}

export interface Source {
  id: string;
  title: string;
  publisher: string;
  url: string;
  type: SourceType;
  accessed: string | null;
}

export interface WeaponImage {
  id: string;
  weaponId: string;
  /** Original file URL on upload.wikimedia.org */
  url: string;
  width: number;
  height: number;
  /** Commons file description page */
  filePage: string;
  fileName: string;
  creator: string;
  license: string;
  licenseUrl: string | null;
  attributionRequired: boolean;
  credit: string | null;
  description: string | null;
  alt: string;
  source: "Wikimedia Commons";
  reviewed: boolean;
  /** "plain": white studio backdrop, blended onto light panels; "scene": shown full-bleed. */
  backdrop: "plain" | "scene";
}

export interface ModelPresets {
  /** Euler rotation (radians) applied to the model so it faces +X with up = +Y. */
  rotation?: [number, number, number];
  /** Initial azimuth/polar for the camera, in radians. */
  azimuth?: number;
  polar?: number;
}

export interface Model3D {
  id: string;
  weaponId: string;
  url: string;
  format: "glb" | "gltf";
  title: string;
  source: string;
  sourceUrl: string;
  sourceUid: string | null;
  creator: string;
  creatorUrl: string | null;
  license: string;
  licenseUrl: string;
  attribution: string;
  modifications: string | null;
  fileSizeBytes: number;
  verified: boolean;
  verificationNotes: string;
  addedAt: string;
  presets: ModelPresets;
}

export interface WeaponVariant {
  id: string;
  weaponId: string;
  name: string;
  note: string | null;
  linkedWeaponId: string | null;
}

export interface WeaponManufacturerLink {
  manufacturerId: string;
  role: ManufacturerRole;
}

export interface Verification {
  status: VerificationStatus;
  method: string;
  checked: string | null;
  matched: string[];
  notes: string | null;
}

export interface Weapon {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  entityType: EntityType;
  domain: Domain;
  categoryId: string;
  secondaryCategoryIds: string[];
  countryIds: string[];
  historicalOrigin: string | null;
  manufacturers: WeaponManufacturerLink[];
  designers: string[];
  classification: string;
  cartridge: string | null;
  developmentPeriod: { start: number | null; end: number | null } | null;
  introductionYear: number | null;
  status: OperationalStatus | null;
  description: string;
  historicalOverview: string;
  variants: WeaponVariant[];
  familyId: string | null;
  relatedIds: string[];
  disputed: Record<string, string>;
  featured: boolean;
  wikipedia: string | null;
  wikidata: string | null;
  sourceIds: string[];
  verification: Verification;
  era: EraId;
}

export interface ArchiveSnapshot {
  categories: Category[];
  countries: Country[];
  manufacturers: Manufacturer[];
  weapons: Weapon[];
  images: WeaponImage[];
  models: Model3D[];
  sources: Source[];
}

/** Compact, serialisable record used by client-side search, explore and compare. */
export interface WeaponSummary {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  entityType: EntityType;
  domain: Domain;
  categoryId: string;
  categoryName: string;
  secondaryCategoryIds: string[];
  countryIds: string[];
  countryNames: string[];
  manufacturerIds: string[];
  manufacturerNames: string[];
  classification: string;
  cartridge: string | null;
  introductionYear: number | null;
  developmentStart: number | null;
  developmentEnd: number | null;
  era: EraId;
  status: OperationalStatus | null;
  verification: VerificationStatus;
  hasModel: boolean;
  image: { url: string; width: number; height: number; alt: string; backdrop: "plain" | "scene" } | null;
  historicalOrigin: string | null;
  context: string;
  disputed: Record<string, string>;
  sourceCount: number;
}

export interface ArchiveStats {
  weapons: number;
  countries: number;
  manufacturers: number;
  categories: number;
  models: number;
  firearms: number;
  missiles: number;
  verified: number;
  partial: number;
  needsVerification: number;
}
