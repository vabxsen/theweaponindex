import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getArchive } from "@/lib/data";
import type { ManufacturerRole } from "@/lib/data/types";
import { StageHero } from "@/components/ui/StageHero";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Flag } from "@/components/ui/Flag";
import { Chip } from "@/components/ui/Badges";
import { WeaponCard } from "@/components/weapons/WeaponCard";
import { categoryLite } from "@/components/home/Sections";
import { Reveal, RevealGroup, RevealItem } from "@/components/fx/Reveal";
import { ROLE_LABELS } from "@/lib/format";

export const dynamicParams = false;

export async function generateStaticParams() {
  const archive = await getArchive();
  return archive.representedManufacturers().map(({ manufacturer }) => ({ slug: manufacturer.slug }));
}

export async function generateMetadata({ params }: PageProps<"/manufacturers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const m = (await getArchive()).manufacturerFromSlug(slug);
  if (!m) return {};
  return { title: m.name, description: m.overview.slice(0, 158) };
}

const TYPE_LABELS: Record<string, string> = {
  company: "Company",
  "state-enterprise": "State enterprise",
  "government-agency": "Government agency",
  "joint-venture": "Joint venture",
  consortium: "Consortium",
  arsenal: "Arsenal",
};

export default async function ManufacturerPage({ params }: PageProps<"/manufacturers/[slug]">) {
  const { slug } = await params;
  const archive = await getArchive();
  const m = archive.manufacturerFromSlug(slug);
  if (!m) notFound();

  const country = archive.country(m.countryId);
  const weapons = archive.weaponsByManufacturer(m.id);
  const roleOf = (wid: string) => weapons.find((w) => w.id === wid)?.manufacturers.find((l) => l.manufacturerId === m.id)?.role;
  const roles: ManufacturerRole[] = ["designer", "developer", "manufacturer", "licensed-producer"];
  const families = weapons.filter((w) => w.entityType === "family" || w.entityType === "system");
  const partners = new Map<string, number>();
  for (const w of weapons) for (const l of w.manufacturers) if (l.manufacturerId !== m.id) partners.set(l.manufacturerId, (partners.get(l.manufacturerId) ?? 0) + 1);
  const firstYear = Math.min(...weapons.map((w) => w.introductionYear ?? Infinity));
  const lastYear = Math.max(...weapons.map((w) => w.introductionYear ?? -Infinity));

  return (
    <>
      <StageHero
        archive={archive}
        records={weapons}
        crumbs={[{ href: "/", label: "Home" }, { href: "/manufacturers", label: "Manufacturers" }, { label: TYPE_LABELS[m.type] ?? "Manufacturer" }]}
        title={m.name}
        lead={
          <>
            <p className="line-clamp-5">{m.overview}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {country && (
                <Link href={`/countries/${country.slug}`} className="pill h-10 bg-ink px-4 text-sm text-white hover:bg-black">
                  <Flag id={country.id} /> {country.name}
                </Link>
              )}
              {m.website && (
                <a href={m.website} target="_blank" rel="noreferrer" className="pill h-10 bg-ink px-4 text-sm text-white hover:bg-black">
                  Official website <ExternalLink className="size-3.5" aria-hidden />
                </a>
              )}
            </div>
          </>
        }
        stats={[
          { label: "Records", value: weapons.length },
          { label: "Founded", value: m.founded ?? "—" },
          { label: "Span", value: Number.isFinite(firstYear) ? (firstYear === lastYear ? firstYear : `${firstYear}–${String(lastYear).slice(2)}`) : "—" },
        ]}
      />

      <Container className="pt-14">
        {(m.aliases.length > 0 || m.relatedOrganizations.length > 0) && (
          <dl className="grid gap-3 rounded-md bg-graphite p-6 text-sm sm:grid-cols-[11rem_1fr]">
            {m.aliases.length > 0 && (
              <>
                <dt className="pt-0.5 text-sm font-medium text-smoke">Also known as</dt>
                <dd className="text-ash">{m.aliases.join(" · ")}</dd>
              </>
            )}
            {m.relatedOrganizations.length > 0 && (
              <>
                <dt className="pt-0.5 text-sm font-medium text-smoke">Related organisations</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {m.relatedOrganizations.map((o) => (
                    <Chip key={o}>{o}</Chip>
                  ))}
                </dd>
              </>
            )}
          </dl>
        )}
      </Container>

      <Container className="py-14">
        {families.length > 0 && (
          <Reveal className="mb-12 rounded-md bg-graphite p-6">
            <h2 className="text-lg font-bold tracking-[-0.03em] text-white">Known families & systems</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {families.map((f) => (
                <li key={f.id}>
                  <Link href={`/weapons/${f.slug}`} className="pill h-10 bg-white/[0.08] px-4 text-sm text-white hover:bg-signal hover:text-black">
                    {f.name}
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        )}

        {roles.map((role) => {
          const items = weapons.filter((w) => roleOf(w.id) === role);
          if (!items.length) return null;
          return (
            <section key={role} className="mb-16">
              <Reveal>
                <SectionHeading eyebrow={`${items.length} ${items.length === 1 ? "record" : "records"}`} title={`As ${ROLE_LABELS[role].toLowerCase()}`} as="h2" />
              </Reveal>
              <RevealGroup className="mt-6 grid gap-x-[var(--gutter)] gap-y-6 sm:grid-cols-2 lg:grid-cols-3" step={0.04}>
                {items.map((w) => (
                  <RevealItem key={w.id}>
                    <WeaponCard weapon={archive.summary(w)} category={categoryLite(archive.category(w.categoryId)!)} />
                  </RevealItem>
                ))}
              </RevealGroup>
            </section>
          );
        })}

        {partners.size > 0 && (
          <Reveal className="rounded-md bg-graphite p-6">
            <h2 className="text-lg font-bold tracking-[-0.03em] text-white">Partners on shared records</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[...partners.entries()]
                .sort((a, b) => b[1] - a[1])
                .map(([id, n]) => {
                  const p = archive.manufacturer(id);
                  if (!p) return null;
                  return (
                    <li key={id}>
                      <Link href={`/manufacturers/${p.slug}`} className="flex min-h-10 items-center justify-between rounded-full px-3 text-sm text-ash hover:bg-white/[0.06] hover:text-white">
                        <span className="flex items-center gap-2">
                          <Flag id={p.countryId} /> {p.name}
                        </span>
                        <span className="tabular-nums text-xs text-smoke">{n}</span>
                      </Link>
                    </li>
                  );
                })}
            </ul>
          </Reveal>
        )}
      </Container>
    </>
  );
}
