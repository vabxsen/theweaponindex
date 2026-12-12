import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { dataSource, getArchive } from "@/lib/data";
import type { EntityType } from "@/lib/data/types";
import { PageHero } from "@/components/ui/PageHero";
import { Container } from "@/components/ui/Section";
import { Reveal } from "@/components/fx/Reveal";
import { ENTITY_DESCRIPTIONS, ENTITY_LABELS } from "@/lib/format";

export const metadata: Metadata = {
  title: "About & methodology",
  description: "How THE WEAPON INDEX sources, verifies and presents its records, what it deliberately leaves out, and how to add records or licensed 3D models.",
};

function Block({ id, n, title, children }: { id: string; n: string; title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <section id={id} aria-labelledby={`${id}-t`} className="scroll-mt-28 grid grid-cols-[minmax(0,1fr)] gap-6 border-t border-white/10 py-14 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="min-w-0">
          <span className="grid h-7 w-fit min-w-9 place-items-center rounded-full bg-white/10 px-2 text-xs font-bold tabular-nums text-white">{n}</span>
          <h2 id={`${id}-t`} className="mt-3 display-md text-white">
            {title}
          </h2>
        </div>
        <div className="prose-twi min-w-0 max-w-3xl">{children}</div>
      </section>
    </Reveal>
  );
}

export default async function AboutPage() {
  const archive = await getArchive();
  const s = archive.stats();
  const sources = archive.snapshot.sources;
  const byPublisher = new Map<string, number>();
  for (const src of sources) byPublisher.set(src.publisher, (byPublisher.get(src.publisher) ?? 0) + 1);
  const publishers = [...byPublisher.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const byType = new Map<string, number>();
  for (const src of sources) byType.set(src.type, (byType.get(src.type) ?? 0) + 1);
  const types: EntityType[] = ["weapon", "variant", "family", "system"];
  const disputedRecords = archive.weapons.filter((w) => Object.keys(w.disputed).length > 0).length;
  const lastChecked = archive.weapons.map((w) => w.verification.checked).filter(Boolean).sort().at(-1);

  return (
    <>
      <PageHero
        crumbs={[{ href: "/", label: "Home" }, { label: "About" }]}
        eyebrow="Methodology & policy"
        title="About the archive"
        description="THE WEAPON INDEX is an educational reference: a sourced, cross-checked catalogue of firearms and missile systems, built to be explored rather than skimmed. This page explains how records are made and what is deliberately left out."
        stats={[
          { label: "Records", value: s.weapons },
          { label: "Sources", value: sources.length },
          { label: "Verified", value: s.verified },
        ]}
      />
      <Container className="pb-10">
        <nav aria-label="On this page" className="flex flex-wrap gap-2 py-8">
          {[
            ["mission", "Mission"],
            ["methodology", "Verification"],
            ["sources", "Sources"],
            ["policy", "Content policy"],
            ["entities", "Record types"],
            ["media", "Images & 3D"],
            ["add-records", "Add records"],
            ["add-models", "Add 3D models"],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="pill pill-dark h-10 px-4 text-sm">
              {label}
            </a>
          ))}
        </nav>

        <Block id="mission" n="01" title="Mission">
          <p>
            Most information about weapons online is scattered, unsourced or written to sell something. This archive brings together the basic, publicly documented facts about each record: what it is,
            where it came from, who made it and when, and its historical context. Every claim traces back to a cited source.
          </p>
          <p>
            It is not exhaustive. A weapon is only added once its core facts can be sourced. The archive does not pad its size with invented, speculative or duplicated entries.
          </p>
        </Block>

        <Block id="methodology" n="02" title="How records are verified">
          <p>Each record&apos;s country of origin, manufacturer and service-entry year are checked automatically against Wikidata, a structured, openly licensed knowledge base:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <span className="text-bone">Country</span>: compared with Wikidata&apos;s “country of origin” (P495). Predecessor states such as the Soviet Union or West Germany are mapped to their modern successors.
            </li>
            <li>
              <span className="text-bone">Manufacturer</span>: compared with “manufacturer” (P176), matching names, former names and related organisations such as parent companies, predecessors and successors.
            </li>
            <li>
              <span className="text-bone">Year</span>: compared with “service entry” (P729) to within one year, or failing that “inception” (P571).
            </li>
          </ul>
          <p>Each record then gets one of three statuses:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <span className="text-signal">Verified</span> ({s.verified}): the country matches, at least two fields match, every mismatch is documented, and at least one independent source (not Wikipedia or Wikidata) is cited.
            </li>
            <li>
              <span className="text-amber">Partially verified</span> ({s.partial}): at least one field matches Wikidata, but the record lacks an independent source or has unconfirmed fields.
            </li>
            <li>
              <span className="text-bone">Needs verification</span> ({s.needsVerification}): nothing could be confirmed automatically.
            </li>
          </ul>
          <p>
            Where sources genuinely disagree, the record keeps the best-supported value and flags the field as <span className="text-amber">disputed</span> with an explanation ({disputedRecords} records
            carry such notes). Disputed values are never silently overwritten.
          </p>
          <p>
            <span className="text-bone">Limits:</span> Wikidata can itself be wrong or incomplete, and automated matching only confirms consistency between sources, not truth. Descriptions and histories are written
            from the cited references and are not machine-verified.{lastChecked && ` Records were last checked on ${lastChecked}.`}
          </p>
        </Block>

        <Block id="sources" n="03" title="Sources">
          <p>Sources are cited in this order of preference: official manufacturer and government publications, then independent research institutions and reference works, then Wikipedia and Wikidata.</p>
          <div className="not-prose mt-6 grid grid-cols-1 gap-[var(--gutter)] sm:grid-cols-2">
            <div className="rounded-md bg-graphite p-5">
              <div className="text-base font-bold text-white">By type</div>
              <ul className="mt-3 space-y-1.5 text-sm">
                {[...byType.entries()]
                  .sort((a, b) => b[1] - a[1])
                  .map(([t, n]) => (
                    <li key={t} className="flex justify-between gap-4">
                      <span className="capitalize text-ash">{t}</span>
                      <span className="font-bold tabular-nums text-bone">{n}</span>
                    </li>
                  ))}
              </ul>
            </div>
            <div className="rounded-md bg-graphite p-5">
              <div className="text-base font-bold text-white">Top publishers</div>
              <ul className="mt-3 space-y-1.5 text-sm">
                {publishers.slice(0, 10).map(([p, n]) => (
                  <li key={p} className="flex justify-between gap-4">
                    <span className="truncate text-ash">{p}</span>
                    <span className="font-bold tabular-nums text-bone">{n}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-4 text-sm">
            {sources.length} sources from {publishers.length} publishers. All external links are checked automatically, and broken links are fixed or removed.
          </p>
        </Block>

        <Block id="policy" n="04" title="Content policy">
          <p>The archive is educational and historical. To keep it that way, it deliberately does not include:</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>performance figures such as range, accuracy, penetration, warhead or payload data;</li>
            <li>construction, assembly, modification or maintenance instructions;</li>
            <li>targeting guidance, tactical employment or operational vulnerabilities.</li>
          </ul>
          <p>
            Countries are listed as modern states. Where a design originated in a predecessor state, the record notes it rather than showing a historical flag. A manufacturer is linked only where the relationship is
            documented; otherwise the record says “attribution not confirmed”.
          </p>
          <p>The archive is not affiliated with any manufacturer, armed force or government.</p>
        </Block>

        <Block id="entities" n="05" title="Record types">
          <p>Missile programmes in particular are often discussed loosely, so every record states what kind of thing it describes:</p>
          <div className="not-prose mt-5 grid grid-cols-1 gap-[var(--gutter)] sm:grid-cols-2">
            {types.map((t) => (
              <div key={t} className="rounded-md bg-graphite p-5">
                <div className="flex items-baseline justify-between">
                  <span className="text-base font-bold text-white">{ENTITY_LABELS[t]}</span>
                  <span className="font-bold tabular-nums text-bone">{archive.weapons.filter((w) => w.entityType === t).length}</span>
                </div>
                <p className="mt-2 text-sm text-ash">{ENTITY_DESCRIPTIONS[t]}</p>
              </div>
            ))}
          </div>
          <p className="mt-4">
            For example, the S-400 is recorded as a system, Patriot as an interceptor family and NASAMS as a system that employs the AIM-120. Storm Shadow and SCALP-EG are the same missile, so they share one record.
          </p>
        </Block>

        <Block id="media" n="06" title="Images & 3D models">
          <p>
            Photographs are freely licensed files from Wikimedia Commons: public domain, CC0, CC BY, CC BY-SA and comparable government licences. Each is credited on its record and on the{" "}
            <Link href="/credits">credits page</Link>. Every image was reviewed against its Commons title and description to confirm it shows the named weapon, not a related variant or a different model.
            Images are shown as resized thumbnails served by Wikimedia.
          </p>
          <p>
            3D models are shown only when a genuine model of that specific weapon exists under a CC0, CC BY or CC BY-SA licence. The archive never displays a generic or unrelated model labelled as the real thing.
            Records without one say “3D model unavailable”. The archive currently holds <span className="text-bone">{s.models}</span> licensed 3D models.
          </p>
        </Block>

        <Block id="add-records" n="07" title="Adding records">
          <p>
            Records live as JSON files in <code>data/seed/weapons/</code>, one per category. A new record needs a name, category, countries, classification, description, historical overview and at least one
            source. Then run:
          </p>
          <pre className="not-prose overflow-x-auto rounded-md bg-graphite p-5 font-mono text-xs text-ash">
            {`npm run research:resolve   # Wikipedia → Wikidata ID + free lead image
npm run research:verify    # cross-check country, maker, year
npm run research:links     # check every source URL
npm run validate           # schema + referential integrity`}
          </pre>
          <p>
            The site currently reads from <span className="text-bone">{dataSource() === "postgres" ? "PostgreSQL" : "the JSON seed files"}</span>. The same data can be loaded into PostgreSQL or Supabase with
            the included schema and seed script; see the project README.
          </p>
        </Block>

        <Block id="add-models" n="08" title="Adding licensed 3D models">
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              Add a Sketchfab API token as <code>SKETCHFAB_API_TOKEN</code> in <code>.env.local</code>. It is used only by local scripts and is never deployed.
            </li>
            <li>
              Run <code>npm run models:discover</code> to list downloadable CC0, CC BY and CC BY-SA candidates. Non-commercial, no-derivatives and likely game-asset rips are excluded automatically.
            </li>
            <li>Confirm each candidate really depicts that weapon. Reject anything generic or ambiguous.</li>
            <li>
              Run <code>npm run models:fetch -- &lt;uid&gt; &lt;slug&gt;</code> to download, compress (Draco/meshopt, WebP textures) and record full attribution and modifications.
            </li>
          </ol>
          <p>
            <a href="https://sketchfab.com/settings/password" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1">
              Get a Sketchfab API token <ArrowUpRight className="size-3.5" aria-hidden />
            </a>
          </p>
        </Block>
      </Container>
    </>
  );
}
