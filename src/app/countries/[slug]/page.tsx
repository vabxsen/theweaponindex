import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { getArchive } from "@/lib/data";
import { StageHero } from "@/components/ui/StageHero";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Flag } from "@/components/ui/Flag";
import { WeaponCard } from "@/components/weapons/WeaponCard";
import { categoryLite } from "@/components/home/Sections";
import { Reveal, RevealGroup, RevealItem } from "@/components/fx/Reveal";

export const dynamicParams = false;

export async function generateStaticParams() {
  const archive = await getArchive();
  return archive.representedCountries().map(({ country }) => ({ slug: country.slug }));
}

export async function generateMetadata({ params }: PageProps<"/countries/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getArchive()).countryFromSlug(slug);
  if (!c) return {};
  return { title: `${c.name} — weapons of origin`, description: c.overview.slice(0, 158) };
}

export default async function CountryPage({ params }: PageProps<"/countries/[slug]">) {
  const { slug } = await params;
  const archive = await getArchive();
  const country = archive.countryFromSlug(slug);
  if (!country) notFound();

  const weapons = archive.weaponsByCountry(country.id);
  const firearms = weapons.filter((w) => w.domain === "firearms").length;
  const based = archive.manufacturersForCountry(country.id).filter((m) => m.countryId === country.id);
  const foreignPartners = archive.manufacturersForCountry(country.id).filter((m) => m.countryId !== country.id);
  const historical = [...new Set(weapons.map((w) => w.historicalOrigin).filter(Boolean))] as string[];
  const joint = weapons.filter((w) => w.countryIds.length > 1);

  const byCategory = archive.categories
    .map((c) => ({ category: c, items: weapons.filter((w) => w.categoryId === c.id) }))
    .filter((g) => g.items.length > 0);
  const maxCat = Math.max(...byCategory.map((g) => g.items.length), 1);

  return (
    <>
      <StageHero
        archive={archive}
        records={weapons}
        crumbs={[{ href: "/", label: "Home" }, { href: "/countries", label: "Countries" }, { label: country.region }]}
        title={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Flag id={country.id} className="h-9 w-[54px] ring-black/10 sm:h-11 sm:w-[66px]" />
            {country.name}
          </span>
        }
        lead={
          <>
            <p className="line-clamp-5">{country.overview}</p>
            {historical.length > 0 && <p className="mt-2 text-sm opacity-80">Includes records that originated in the {historical.join(", the ")}.</p>}
          </>
        }
        stats={[
          { label: "Records", value: weapons.length },
          { label: "Firearms", value: firearms },
          { label: "Missiles", value: weapons.length - firearms },
        ]}
      />

      <Container className="py-14">
        <div className="grid gap-[var(--gutter)] lg:grid-cols-[1fr_1fr]">
          <Reveal className="rounded-md bg-graphite p-6">
            <h2 className="text-lg font-bold tracking-[-0.03em] text-white">Records by category</h2>
            <ul className="mt-5 space-y-2.5">
              {byCategory.map(({ category, items }) => (
                <li key={category.id}>
                  <Link href={`#cat-${category.slug}`} className="group grid grid-cols-[minmax(0,11rem)_1fr_2rem] items-center gap-3 text-sm">
                    <span className="truncate text-ash group-hover:text-bone">{category.name}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                      <span className="block h-full rounded-full bg-signal" style={{ width: `${(items.length / maxCat) * 100}%` }} />
                    </span>
                    <span className="text-right tabular-nums text-ash">{items.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="rounded-md bg-graphite p-6" delay={0.08}>
            <h2 className="text-lg font-bold tracking-[-0.03em] text-white">Manufacturers based in {country.name}</h2>
            {based.length === 0 ? (
              <p className="mt-5 text-sm text-ash">No manufacturers based here are linked to archived records.</p>
            ) : (
              <ul className="mt-4 divide-y divide-white/10">
                {based.map((m) => (
                  <li key={m.id}>
                    <Link href={`/manufacturers/${m.slug}`} className="group flex items-center justify-between py-2.5 text-sm">
                      <span className="text-bone group-hover:text-signal">{m.name}</span>
                      <span className="flex items-center gap-2 text-xs text-smoke">
                        {archive.manufacturerCount(m.id)} records <ArrowUpRight className="size-3.5" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {foreignPartners.length > 0 && (
              <p className="mt-4 border-t border-white/10 pt-4 text-xs leading-relaxed text-smoke">
                Foreign partners on records from {country.name}:{" "}
                {foreignPartners.map((m, i) => (
                  <span key={m.id}>
                    {i > 0 && ", "}
                    <Link href={`/manufacturers/${m.slug}`} className="text-ash hover:text-bone">
                      {m.name}
                    </Link>
                  </span>
                ))}
                .
              </p>
            )}
            {joint.length > 0 && (
              <p className="mt-3 text-xs text-smoke">
                {joint.length} {joint.length === 1 ? "record is" : "records are"} jointly developed with other countries.
              </p>
            )}
          </Reveal>
        </div>

        {byCategory.map(({ category, items }) => (
          <section key={category.id} id={`cat-${category.slug}`} className="mt-16 scroll-mt-28">
            <Reveal>
              <SectionHeading eyebrow={`${items.length} ${items.length === 1 ? "record" : "records"}`} title={category.name} action={{ href: `/category/${category.slug}`, label: "Whole category" }} as="h2" />
            </Reveal>
            <RevealGroup className="mt-6 grid gap-x-[var(--gutter)] gap-y-6 sm:grid-cols-2 lg:grid-cols-3" step={0.04}>
              {items.map((w) => (
                <RevealItem key={w.id}>
                  <WeaponCard weapon={archive.summary(w)} category={categoryLite(category)} />
                </RevealItem>
              ))}
            </RevealGroup>
          </section>
        ))}
      </Container>
    </>
  );
}
