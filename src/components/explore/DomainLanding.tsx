import Link from "next/link";
import type { Archive } from "@/lib/data";
import type { Domain } from "@/lib/data/types";
import { Container, SectionHeading } from "@/components/ui/Section";
import { Stage, StageCta } from "@/components/ui/Stage";
import { CategoryTile, StageSubject, pickSubject } from "@/components/ui/StageSubject";
import { Marquee } from "@/components/ui/Marquee";
import { Reveal, RevealGroup, RevealItem } from "@/components/fx/Reveal";
import { Explore } from "./Explore";
import { exploreProps } from "./explore-data";

export function DomainLanding({
  archive,
  domain,
  title,
  description,
  intro,
}: {
  archive: Archive;
  domain: Domain;
  title: string;
  code?: string;
  description: React.ReactNode;
  intro?: React.ReactNode;
}) {
  const cats = archive.categoriesIn(domain);
  const weapons = archive.weaponsInDomain(domain);
  const countries = new Set(weapons.flatMap((w) => w.countryIds)).size;
  const makers = new Set(weapons.flatMap((w) => w.manufacturers.map((m) => m.manufacturerId))).size;
  const light = domain === "firearms";
  const subject = pickSubject(archive, archive.featured().filter((w) => w.domain === domain).concat(weapons), light);
  const subjectCat = subject ? archive.category(subject.categoryId) : null;

  return (
    <>
      <Stage
        tone={light ? "grey" : "blue"}
        titleAs="h1"
        className="mt-[var(--gutter)] min-h-[640px] pt-[calc(var(--nav-h)-1rem)] lg:min-h-[calc(100svh-2*var(--gutter))]"
        eyebrow={
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link href="/" className="hover:underline">
                  Home
                </Link>
              </li>
              <li aria-hidden>—</li>
              <li>
                <Link href="/explore" className="hover:underline">
                  Explore
                </Link>
              </li>
              <li aria-hidden>—</li>
              <li aria-current="page">{title}</li>
            </ol>
          </nav>
        }
        title={title}
        lead={<p className="max-w-xl text-base leading-relaxed">{description}</p>}
        aside={
          <dl className="flex gap-6 md:justify-end">
            {[
              ["Records", weapons.length],
              ["Countries", countries],
              ["Makers", makers],
            ].map(([k, v]) => (
              <div key={k}>
                <dd className="text-3xl font-bold tracking-[-0.04em] tabular-nums">{v}</dd>
                <dt className="text-xs font-medium opacity-75">{k}</dt>
              </div>
            ))}
          </dl>
        }
        bodyClassName="min-h-[300px]"
        cta={subject && <StageCta label={subject.name} href={`/weapons/${subject.slug}`} action="view" />}
      >
        {subject && <StageSubject image={archive.imageFor(subject.id) ?? null} icon={subjectCat?.icon ?? ""} light={light} priority />}
      </Stage>

      <Marquee className="my-6 text-white sm:my-10">{`${cats.length} categories –`}</Marquee>

      <Container>
        <RevealGroup className="grid gap-x-[var(--gutter)] gap-y-7 sm:grid-cols-2 lg:grid-cols-3" step={0.04}>
          {cats.map((c) => {
            const rep = pickSubject(archive, archive.weaponsInCategory(c.id, false), true);
            return (
              <RevealItem key={c.id}>
                <CategoryTile
                  href={`/category/${c.slug}`}
                  name={c.name}
                  note={c.description}
                  count={archive.categoryCount(c.id)}
                  image={rep ? (archive.imageFor(rep.id) ?? null) : null}
                  icon={c.icon}
                />
              </RevealItem>
            );
          })}
        </RevealGroup>
      </Container>

      {intro && <Container className="pt-20">{intro}</Container>}

      <Container className="pt-24">
        <Reveal>
          <SectionHeading eyebrow={`All ${title.toLowerCase()}`} title={`Browse ${weapons.length} records`} />
        </Reveal>
        <div className="mt-8">
          <Explore {...exploreProps(archive, { domain })} />
        </div>
      </Container>
    </>
  );
}
