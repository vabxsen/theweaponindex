/**
 * Static imports of the JSON seed files. Using imports (rather than fs reads)
 * keeps the data bundled with the server build so it works identically in
 * local dev, `next build` and on Vercel.
 */
import categories from "@data/seed/categories.json";
import countries from "@data/seed/countries.json";
import manufacturers from "@data/seed/manufacturers.json";
import images from "@data/seed/images.json";
import models from "@data/seed/models.json";

import handguns from "@data/seed/weapons/handguns.json";
import submachineGuns from "@data/seed/weapons/submachine-guns.json";
import assaultRifles from "@data/seed/weapons/assault-rifles.json";
import battleRifles from "@data/seed/weapons/battle-rifles.json";
import sniperRifles from "@data/seed/weapons/sniper-rifles.json";
import shotguns from "@data/seed/weapons/shotguns.json";
import machineGuns from "@data/seed/weapons/machine-guns.json";
import ballisticMissiles from "@data/seed/weapons/ballistic-missiles.json";
import cruiseMissiles from "@data/seed/weapons/cruise-missiles.json";
import antiTank from "@data/seed/weapons/anti-tank-guided-missiles.json";
import surfaceToAir from "@data/seed/weapons/surface-to-air-missiles.json";
import airToAir from "@data/seed/weapons/air-to-air-missiles.json";
import antiShip from "@data/seed/weapons/anti-ship-missiles.json";
import airToSurface from "@data/seed/weapons/air-to-surface-missiles.json";
import hypersonic from "@data/seed/weapons/hypersonic-missiles.json";
import slbm from "@data/seed/weapons/submarine-launched-ballistic-missiles.json";

import type { RawSeed } from "./normalize";

export const WEAPON_FILES = {
  handguns,
  "submachine-guns": submachineGuns,
  "assault-rifles": assaultRifles,
  "battle-rifles": battleRifles,
  "sniper-rifles": sniperRifles,
  shotguns,
  "machine-guns": machineGuns,
  "ballistic-missiles": ballisticMissiles,
  "cruise-missiles": cruiseMissiles,
  "anti-tank-guided-missiles": antiTank,
  "surface-to-air-missiles": surfaceToAir,
  "air-to-air-missiles": airToAir,
  "anti-ship-missiles": antiShip,
  "air-to-surface-missiles": airToSurface,
  "hypersonic-missiles": hypersonic,
  "submarine-launched-ballistic-missiles": slbm,
} as const;

export const rawSeed: RawSeed = {
  categories: categories as unknown[],
  countries: countries as unknown[],
  manufacturers: manufacturers as unknown[],
  weapons: Object.values(WEAPON_FILES).flatMap((f) => f as unknown[]),
  images: images as unknown[],
  models: models as unknown[],
};
