import type { EntityType, EraId, OperationalStatus, VerificationStatus, ManufacturerRole } from "@/lib/data/types";

export const ERA_LABELS: Record<EraId, string> = {
  "pre-1945": "Pre-1945",
  "1945-1969": "1945 – 1969",
  "1970-1989": "1970 – 1989",
  "1990-2009": "1990 – 2009",
  "2010-present": "2010 – present",
  unknown: "Undated",
};

export const ERA_DESCRIPTIONS: Record<EraId, string> = {
  "pre-1945": "World Wars era",
  "1945-1969": "Early Cold War",
  "1970-1989": "Late Cold War",
  "1990-2009": "Post–Cold War",
  "2010-present": "Contemporary",
  unknown: "Year not verified",
};

export const STATUS_LABELS: Record<OperationalStatus, string> = {
  "in-service": "In service",
  "limited-service": "Limited service",
  retired: "Retired",
  "in-development": "In development",
  cancelled: "Cancelled",
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  verified: "Verified",
  partial: "Partially verified",
  "needs-verification": "Needs verification",
};

export const ENTITY_LABELS: Record<EntityType, string> = {
  weapon: "Individual weapon",
  variant: "Variant",
  family: "Weapon family",
  system: "Weapon system",
};

export const ENTITY_SHORT: Record<EntityType, string> = {
  weapon: "Weapon",
  variant: "Variant",
  family: "Family",
  system: "System",
};

export const ENTITY_DESCRIPTIONS: Record<EntityType, string> = {
  weapon: "A single, distinct weapon design.",
  variant: "A sub-model derived from a parent design.",
  family: "A group of closely related designs or missile types sharing a lineage.",
  system: "A complete weapon system — launchers, sensors, command elements and the missiles they employ — rather than a single missile.",
};

export const ROLE_LABELS: Record<ManufacturerRole, string> = {
  designer: "Designer",
  manufacturer: "Manufacturer",
  developer: "Developer",
  "licensed-producer": "Licensed producer",
};

export function formatPeriod(p: { start: number | null; end: number | null } | null): string | null {
  if (!p || (p.start == null && p.end == null)) return null;
  if (p.start != null && p.end != null) return p.start === p.end ? `${p.start}` : `${p.start} – ${p.end}`;
  if (p.start != null) return `${p.start} –`;
  return `– ${p.end}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function pad(n: number, size = 3) {
  return String(n).padStart(size, "0");
}
