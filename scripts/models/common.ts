/**
 * Shared helpers for the 3D-model scripts. Only CC0, CC BY and CC BY-SA models
 * may be self-hosted; game-asset rips are excluded by keyword.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ROOT, USER_AGENT, sleep } from "../lib/seed-files";

export const SKETCHFAB_API = "https://api.sketchfab.com/v3";

/** Sketchfab licence label → archive licence id + canonical URL. */
export const LICENSES: Record<string, { id: "CC0-1.0" | "CC-BY-4.0" | "CC-BY-SA-4.0"; url: string; label: string }> = {
  "CC0 Public Domain": { id: "CC0-1.0", url: "https://creativecommons.org/publicdomain/zero/1.0/", label: "CC0 1.0" },
  "CC Attribution": { id: "CC-BY-4.0", url: "https://creativecommons.org/licenses/by/4.0/", label: "CC BY 4.0" },
  "CC Attribution-ShareAlike": { id: "CC-BY-SA-4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/", label: "CC BY-SA 4.0" },
};

/** Titles, tags or descriptions naming a game franchise or a rip are excluded outright. */
const RIP_PATTERNS = [
  /\bcs ?: ?go\b/i, /\bcsgo\b/i, /counter[- ]?strike/i, /\btarkov\b/i, /call of duty/i, /\bcod\b/i, /\bwarzone\b/i, /\bmw(19|2|3|22)\b/i,
  /battlefield/i, /\bpubg\b/i, /\bfortnite\b/i, /\bvalorant\b/i, /\bapex legends\b/i, /rainbow six/i, /\bgta\b/i, /\bstalker\b/i,
  /\bhalf[- ]life\b/i, /\binsurgency\b/i, /\barma ?[234]\b/i, /\bmetro (2033|exodus|last light)\b/i, /\bripped?\b/i, /\bgame rip\b/i, /\bextracted from\b/i,
  /ghost recon/i, /\benlisted\b/i, /armou?red warfare/i, /\bwarno\b/i, /war thunder/i, /world of tanks/i, /\bsquad\b.*\bgame\b/i, /\bdcs\b/i, /arknights/i, /devil may cry/i, /\btacz\b/i, /\bmod\b/i, /\bgame asset\b/i, /\bblockbench\b/i, /\bminecraft\b/i, /\broblox\b/i, /\bfan ?art\b/i, /\bstylized\b/i, /\bstylised\b/i, /\bcartoon\b/i, /\blow[- ]?poly\b/i, /\btoy\b/i, /\bnerf\b/i, /\bairsoft\b/i,
];

export function looksLikeRip(...texts: (string | null | undefined)[]) {
  const t = texts.filter(Boolean).join(" \n ");
  return RIP_PATTERNS.find((p) => p.test(t)) ?? null;
}

export function loadToken(): string | null {
  const envFile = join(ROOT, ".env.local");
  if (!process.env.SKETCHFAB_API_TOKEN && existsSync(envFile)) {
    try {
      process.loadEnvFile(envFile);
    } catch {
      /* ignore malformed file; handled below */
    }
  }
  const token = process.env.SKETCHFAB_API_TOKEN?.trim();
  return token ? token : null;
}

export async function sketchfab<T>(path: string, token?: string | null, attempt = 0): Promise<T> {
  const res = await fetch(`${SKETCHFAB_API}${path}`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...(token ? { Authorization: `Token ${token}` } : {}) },
  });
  if (res.status === 429 && attempt < 4) {
    await sleep(2000 * (attempt + 1));
    return sketchfab<T>(path, token, attempt + 1);
  }
  if (!res.ok) throw new Error(`Sketchfab ${path} → HTTP ${res.status}`);
  return (await res.json()) as T;
}

export interface SketchfabModel {
  uid: string;
  name: string;
  description?: string;
  viewerUrl: string;
  isDownloadable: boolean;
  isAgeRestricted?: boolean;
  faceCount?: number;
  license: { label: string } | null;
  user: { username: string; displayName: string; profileUrl: string };
  tags?: { name: string }[];
  thumbnails?: { images: { url: string; width: number }[] };
  archives?: { glb?: { size: number; textureMaxResolution?: number } };
}

export const compact = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
