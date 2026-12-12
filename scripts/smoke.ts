/**
 * npm run smoke [-- --base https://preview.example.vercel.app]
 *
 * Crawls every generated route (home, listings, every weapon, country,
 * manufacturer and category page, the search index) and checks for HTTP 200,
 * plus that unknown routes return 404. Defaults to http://localhost:3000.
 * For a protected Vercel preview, pass --share <token> (from a share link's
 * _vercel_share parameter) or --bypass <secret> (Protection Bypass for Automation).
 */
import { normalizeSeed } from "../src/lib/data/normalize";
import { USER_AGENT, loadRawSeed } from "./lib/seed-files";

const args = process.argv.slice(2);
const arg = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const base = (arg("base") ?? "http://localhost:3000").replace(/\/$/, "");
const bypass = arg("bypass");

const { snapshot } = normalizeSeed(loadRawSeed());
const countryIds = new Set(snapshot.weapons.flatMap((w) => w.countryIds));
const mfrIds = new Set(snapshot.weapons.flatMap((w) => w.manufacturers.map((m) => m.manufacturerId)));

const routes = [
  "/",
  "/explore",
  "/explore?q=ak47&domain=firearms",
  "/firearms",
  "/missiles",
  "/countries",
  "/manufacturers",
  "/compare",
  "/compare?w=ak-47,m16",
  "/about",
  "/credits",
  "/api/index",
  "/data/globe-points.json",
  "/draco/draco_decoder.wasm",
  ...snapshot.categories.map((c) => `/category/${c.slug}`),
  ...snapshot.weapons.map((w) => `/weapons/${w.slug}`),
  ...snapshot.countries.filter((c) => countryIds.has(c.id)).map((c) => `/countries/${c.slug}`),
  ...snapshot.manufacturers.filter((m) => mfrIds.has(m.id)).map((m) => `/manufacturers/${m.slug}`),
  ...snapshot.models.map((m) => m.url).filter((u) => u.startsWith("/")),
];
const expect404 = ["/this-route-does-not-exist", "/weapons/not-a-real-weapon"];

const headers: Record<string, string> = { "User-Agent": USER_AGENT };
if (bypass) headers["x-vercel-protection-bypass"] = bypass;

// --share <token>: a Vercel share link token (?_vercel_share=…). Exchanged once
// for the deployment's auth cookie, which is then sent with every request.
const share = arg("share");
if (share) {
  const res = await fetch(`${base}/?_vercel_share=${encodeURIComponent(share)}`, { headers, redirect: "manual" });
  const cookies = res.headers.getSetCookie().map((c) => c.split(";")[0]);
  if (!cookies.length) {
    console.error(`✖ Share token was not accepted (HTTP ${res.status}).`);
    process.exit(1);
  }
  headers.Cookie = cookies.join("; ");
}

let failures = 0;
let done = 0;
const queue = [...routes.map((r) => [r, 200] as const), ...expect404.map((r) => [r, 404] as const)];
const started = Date.now();

async function worker() {
  for (let item = queue.shift(); item; item = queue.shift()) {
    const [route, want] = item;
    try {
      const res = await fetch(base + route, { headers, redirect: "manual" });
      if (res.status !== want) {
        failures++;
        console.log(`✖ ${res.status} (want ${want}) ${route}`);
      }
      await res.arrayBuffer();
    } catch (e) {
      failures++;
      console.log(`✖ ERR ${route} — ${(e as Error).message}`);
    }
    done++;
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

console.log(`\n${done - failures}/${done} routes OK against ${base} in ${((Date.now() - started) / 1000).toFixed(1)}s`);
if (failures) process.exit(1);
