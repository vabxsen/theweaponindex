import type { Metadata } from "next";
import Link from "next/link";
import { getArchive } from "@/lib/data";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Section";

export const metadata: Metadata = {
  title: "Image & asset credits",
  description: "Attribution for every photograph, 3D model, font, library and dataset used by THE WEAPON INDEX.",
};

const ASSETS: { name: string; use: string; license: string; url: string }[] = [
  { name: "Inter", use: "Body text", license: "SIL Open Font License 1.1", url: "https://fonts.google.com/specimen/Inter" },
  { name: "Space Grotesk", use: "Headings", license: "SIL Open Font License 1.1", url: "https://fonts.google.com/specimen/Space+Grotesk" },
  { name: "Orbitron", use: "Logo and labels", license: "SIL Open Font License 1.1", url: "https://fonts.google.com/specimen/Orbitron" },
  { name: "Rajdhani", use: "Data readouts", license: "SIL Open Font License 1.1", url: "https://fonts.google.com/specimen/Rajdhani" },
  { name: "country-flag-icons", use: "Country flags", license: "MIT", url: "https://gitlab.com/catamphetamine/country-flag-icons" },
  { name: "Natural Earth (via world-atlas)", use: "Land outlines for the globe", license: "Public domain", url: "https://www.naturalearthdata.com/" },
  { name: "Wikidata", use: "Identifiers and cross-checks", license: "CC0 1.0", url: "https://www.wikidata.org/" },
  { name: "Wikipedia", use: "Reference articles (linked, not copied)", license: "CC BY-SA 4.0", url: "https://en.wikipedia.org/" },
  { name: "Lucide", use: "Interface icons", license: "ISC", url: "https://lucide.dev/" },
  { name: "three.js / React Three Fiber / drei", use: "3D rendering", license: "MIT", url: "https://threejs.org/" },
  { name: "Draco", use: "3D mesh decompression", license: "Apache 2.0", url: "https://google.github.io/draco/" },
];

export default async function CreditsPage() {
  const archive = await getArchive();
  const images = [...archive.snapshot.images].sort((a, b) => {
    const wa = archive.weapons.find((w) => w.id === a.weaponId)?.name ?? "";
    const wb = archive.weapons.find((w) => w.id === b.weaponId)?.name ?? "";
    return wa.localeCompare(wb);
  });
  const models = archive.snapshot.models;
  const licences = new Map<string, number>();
  for (const i of images) licences.set(i.license, (licences.get(i.license) ?? 0) + 1);

  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Home" }, { href: "/about", label: "About" }, { label: "Credits" }]}
        eyebrow="Attribution"
        title="Image & asset credits"
        description="Every photograph and 3D model is credited to its author under its licence. Photographs come from Wikimedia Commons and are shown as resized thumbnails with no other changes."
        stats={[
          { label: "Photos", value: images.length },
          { label: "3D models", value: models.length },
          { label: "Licences", value: licences.size },
        ]}
      />
      <Container className="py-12">
        <section aria-labelledby="photos">
          <h2 id="photos" className="display-md text-white">
            Photographs
          </h2>
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-smoke">
            {[...licences.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([l, n]) => (
                <span key={l} className="rounded-full bg-white/10 px-3 py-1">
                  {l} · {n}
                </span>
              ))}
          </div>
          <div data-lenis-prevent className="mt-6 overflow-x-auto rounded-md bg-[#121212]">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="text-sm text-smoke">
                  <th scope="col" className="p-3 font-normal">Record</th>
                  <th scope="col" className="p-3 font-normal">File</th>
                  <th scope="col" className="p-3 font-normal">Author</th>
                  <th scope="col" className="p-3 font-normal">Licence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {images.map((i) => {
                  const w = archive.weapons.find((x) => x.id === i.weaponId);
                  return (
                    <tr key={i.id} className="align-top">
                      <td className="p-3">
                        {w ? (
                          <Link href={`/weapons/${w.slug}`} className="text-bone hover:text-signal">
                            {w.name}
                          </Link>
                        ) : (
                          i.weaponId
                        )}
                      </td>
                      <td className="max-w-xs p-3">
                        <a href={i.filePage} target="_blank" rel="noreferrer" className="break-all text-ash underline decoration-white/15 underline-offset-2 hover:text-bone">
                          {i.fileName.replace(/_/g, " ")}
                        </a>
                      </td>
                      <td className="max-w-[16rem] p-3 text-ash">{i.creator}</td>
                      <td className="p-3">
                        {i.licenseUrl ? (
                          <a href={i.licenseUrl} target="_blank" rel="noreferrer license" className="whitespace-nowrap text-ash underline decoration-white/15 underline-offset-2 hover:text-bone">
                            {i.license}
                          </a>
                        ) : (
                          <span className="whitespace-nowrap text-ash">{i.license}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="models" className="mt-16">
          <h2 id="models" className="display-md text-white">
            3D models
          </h2>
          {models.length === 0 ? (
            <p className="mt-3 max-w-2xl text-sm text-ash">
              No 3D models have been integrated yet. Models are added only when a genuine, correctly licensed model of the specific weapon is available (see{" "}
              <Link href="/about#add-models" className="text-signal hover:underline">
                how models are added
              </Link>
              ).
            </p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm">
              {models.map((m) => (
                <li key={m.id} className="rounded-md bg-graphite p-5 text-ash">
                  <a href={m.sourceUrl} target="_blank" rel="noreferrer" className="text-bone hover:text-signal">
                    {m.title}
                  </a>{" "}
                  by {m.creator} · <a href={m.licenseUrl} target="_blank" rel="noreferrer license">{m.license}</a> · {m.source}
                  {m.modifications && <> · Changes: {m.modifications}</>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="assets" className="mt-16">
          <h2 id="assets" className="display-md text-white">
            Fonts, libraries & data
          </h2>
          <ul className="mt-5 grid gap-[var(--gutter)] sm:grid-cols-2 lg:grid-cols-3">
            {ASSETS.map((a) => (
              <li key={a.name} className="rounded-md bg-graphite p-5">
                <a href={a.url} target="_blank" rel="noreferrer" className="font-bold tracking-[-0.02em] text-bone hover:text-signal">
                  {a.name}
                </a>
                <p className="mt-1 text-xs text-smoke">
                  {a.use} · {a.license}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </>
  );
}
