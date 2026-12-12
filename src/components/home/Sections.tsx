import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Archive } from "@/lib/data";
import type { Category, Weapon } from "@/lib/data/types";
import { WeaponCard, type CategoryLite } from "@/components/weapons/WeaponCard";
import { WeaponImage } from "@/components/weapons/WeaponImage";
import { ArrowDot, Stage, StageCta } from "@/components/ui/Stage";
import { Container, SectionHeading } from "@/components/ui/Section";
import { homeLead, pickSubject } from "@/components/ui/StageSubject";
import { Flag } from "@/components/ui/Flag";
import { HeroSearch } from "./HeroSearch";

export const categoryLite = (c: Category): CategoryLite => ({ id: c.id, name: c.name, shortName: c.shortName, code: c.code, accent: c.accent, icon: c.icon });

function img(archive: Archive, w: Weapon | null) {
  return w ? (archive.imageFor(w.id) ?? null) : null;
}

/* ── Hero: what this is, a search box and the two ways in ───────── */
export function HomeHero({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const lead = homeLead(archive);
  return (
    <section aria-labelledby="home-title" className="stage stage-hero mx-[var(--gutter)] mt-[var(--gutter)]">
      <div className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-4 px-6 pb-6 pt-9 sm:px-10 sm:pt-12 lg:min-h-[540px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-8 lg:py-12">
        <div className="relative z-10 min-w-0 max-w-xl">
          <h1 id="home-title" className="display-xl text-white">
            The world&rsquo;s arsenal, indexed.
          </h1>
          <p className="mt-4 max-w-lg text-lg leading-snug text-white">
            {s.weapons} firearms and missile systems from {s.countries} countries — sourced, cross-checked and openly licensed.
          </p>
          <HeroSearch total={s.weapons} className="mt-7" />
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/firearms" className="pill pill-volt h-12 px-5 text-[0.9375rem] font-semibold">
              Browse firearms <span className="tabular-nums text-black/60">{s.firearms}</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/missiles" className="pill pill-dark h-12 px-5 text-[0.9375rem] font-semibold">
              Browse missiles <span className="tabular-nums text-white/60">{s.missiles}</span>
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        {lead && (
          <Link href={`/weapons/${lead.slug}`} className="group relative block h-56 sm:h-80 lg:h-[440px]" aria-label={`View ${lead.name}`}>
            <WeaponImage
              image={img(archive, lead)}
              icon=""
              surface="well"
              priority
              sizes="(min-width: 1024px) 50vw, 90vw"
              className="absolute inset-0"
              imgClassName="-rotate-[7deg] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:-rotate-[5deg] group-hover:scale-[1.02]"
            />
            <span className="pill pill-dark absolute bottom-0 right-0 h-10 px-4 text-sm font-semibold">
              {lead.name} <ArrowRight className="size-4" aria-hidden />
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}

/* ── Featured records ───────────────────────────────────────── */
export function FeaturedRecords({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const featured = archive.featured();
  if (!featured.length) return null;
  return (
    <Container className="pt-16 sm:pt-20">
      <SectionHeading
        eyebrow="Featured"
        title="Start with these records"
        description="Well-documented firearms and missiles, each with its sources, history and image credits."
        action={{ href: "/explore", label: `Explore all ${s.weapons}` }}
      />
      <div className="mt-8 grid gap-x-[var(--gutter)] gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map((w) => (
          <WeaponCard key={w.id} weapon={archive.summary(w)} category={categoryLite(archive.category(w.categoryId)!)} />
        ))}
      </div>
    </Container>
  );
}

/* ── Every category, both domains ───────────────────────────── */
export function CategoryIndex({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const groups = [
    { domain: "firearms" as const, label: "Firearms", total: s.firearms },
    { domain: "missiles" as const, label: "Missiles", total: s.missiles },
  ];
  return (
    <Container className="pt-16 sm:pt-20">
      <SectionHeading eyebrow="Browse" title="By category" />
      {groups.map((g) => {
        const cats = archive.categoriesIn(g.domain).filter((c) => archive.categoryCount(c.id) > 0);
        return (
          <div key={g.domain} className="mt-8">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-lg font-bold tracking-[-0.02em] text-white">{g.label}</h3>
              <Link href={`/${g.domain}`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-white hover:text-signal">
                All {g.total} {g.label.toLowerCase()} <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {cats.map((c) => {
                const rep = pickSubject(archive, archive.weaponsInCategory(c.id, false), true);
                return (
                  <li key={c.id}>
                    <Link href={`/category/${c.slug}`} className="group flex items-center gap-4 rounded-md bg-graphite p-2 pr-4 ring-1 ring-white/[0.07] transition-colors hover:bg-gunmetal">
                      <span className="well surface-light relative h-16 w-24 shrink-0 rounded-[0.75rem]">
                        <WeaponImage image={img(archive, rep)} icon={c.icon} surface="well" sizes="96px" className="absolute inset-0" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 font-semibold leading-tight text-white">{c.name}</span>
                        <span className="mt-0.5 block text-sm text-smoke">{archive.categoryCount(c.id)} records</span>
                      </span>
                      <ArrowDot className="size-7" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </Container>
  );
}

/* ── Countries of origin ────────────────────────────────────── */
export function CountryRow({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const countries = archive.representedCountries().slice(0, 12);
  return (
    <Container className="pt-16 sm:pt-20">
      <SectionHeading eyebrow="By origin" title={`${s.countries} countries`} action={{ href: "/countries", label: `All ${s.countries} countries` }} />
      <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {countries.map(({ country, count }) => (
          <li key={country.id}>
            <Link href={`/countries/${country.slug}`} className="group block rounded-md bg-graphite p-2.5 ring-1 ring-white/[0.07] transition-colors hover:bg-gunmetal">
              <Flag id={country.id} className="h-auto w-full rounded-[0.5rem]" />
              <span className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                <span className="truncate text-sm font-semibold text-white">{country.name}</span>
                <span className="text-sm tabular-nums text-smoke">{count}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}

/* ── Compare promo ──────────────────────────────────────────── */
export function ComparePromo({ archive }: { archive: Archive }) {
  const lead = homeLead(archive);
  const plainFirearms = archive.weaponsInDomain("firearms").filter((w) => w.id !== lead?.id && archive.imageFor(w.id)?.backdrop === "plain");
  const pairA = plainFirearms.find((w) => w.featured) ?? plainFirearms[0] ?? null;
  const pairB = plainFirearms.find((w) => w.id !== pairA?.id && w.categoryId !== pairA?.categoryId) ?? null;
  return (
    <div className="pt-16 sm:pt-20">
      <Stage
        tone="grey"
        className="min-h-[440px] lg:min-h-[500px]"
        title="Compare up to four records, side by side."
        aside={<p>Origin, makers, classification and service history in one table. Gaps say &ldquo;Not documented&rdquo;; disputed values are flagged.</p>}
        cta={<StageCta href="/compare">Compare weapons</StageCta>}
        bodyClassName="min-h-[200px] sm:min-h-[240px]"
      >
        <div className="absolute inset-x-[4%] inset-y-0 grid grid-cols-2 gap-[4%]">
          {[pairA, pairB].map(
            (w, i) =>
              w && (
                <WeaponImage
                  key={w.id}
                  image={img(archive, w)}
                  icon=""
                  surface="well"
                  sizes="(min-width: 768px) 45vw, 50vw"
                  className="h-full w-full"
                  imgClassName={i === 0 ? "-rotate-[5deg]" : "rotate-[5deg]"}
                />
              ),
          )}
        </div>
      </Stage>
    </div>
  );
}
