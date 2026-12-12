/**
 * npm run globe:points
 *
 * Samples an even grid of points over land (Natural Earth 1:110m via world-atlas,
 * public domain) and writes public/data/globe-points.json for the hero globe.
 * Longitude spacing widens with latitude so dots stay evenly spaced on the sphere.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { ROOT } from "../lib/seed-files";

const topo = JSON.parse(readFileSync(join(ROOT, "node_modules", "world-atlas", "land-110m.json"), "utf8")) as Topology<{
  land: GeometryCollection;
}>;
const land = feature(topo, topo.objects.land);

const STEP = 1.55; // degrees between dots
const points: number[] = [];
for (let lat = -56; lat <= 78; lat += STEP) {
  const lngStep = STEP / Math.max(Math.cos((lat * Math.PI) / 180), 0.2);
  for (let lng = -180; lng < 180; lng += lngStep) {
    if (geoContains(land, [lng, lat])) points.push(Math.round(lat * 10) / 10, Math.round(lng * 10) / 10);
  }
}

const out = join(ROOT, "public", "data");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "globe-points.json"), JSON.stringify({ step: STEP, source: "Natural Earth (public domain) via world-atlas", points }));
console.log(`[globe] ${points.length / 2} land points → public/data/globe-points.json`);
