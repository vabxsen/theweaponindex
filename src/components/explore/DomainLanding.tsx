import Link from "next/link";
import type { Archive } from "@/lib/data";
import type { Domain } from "@/lib/data/types";
import { Container, SectionHeading } from "@/components/ui/Section";
import { SplitStage } from "@/components/ui/Stage";
import { CategoryTile, StageSubject, homeLead, pickSubject } from "@/components/ui/StageSubject";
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
  // Don't repeat the home page's hero record here.
  const lead = homeLead(archive);
  const subject = pickSubject(archive, archive.featured().filter((w) => w.domain === domain).concat(weapons), light, lead ? [lead.id] : []);
  const subjectCat = subject ? archive.category(subject.categoryId) : null;

  return (
    <>
      <SplitStage
        tone={light ? "grey" : "blue"}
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
        lead={<p>{description}</p>}
        stats={[
          { label: "Records", value: weapons.length },
          { label: "Countries", value: countries },
          { label: "Manufacturers", value: makers },
        ]}
        media={subject && <StageSubject image={archive.imageFor(subject.id) ?? null} icon={subjectCat?.icon ?? ""} light={light} priority split />}
        mediaLink={subject ? { href: `/weapons/${subject.slug}`, label: `View ${subject.name}` } : undefined}
      />

      <Container className="pt-12 sm:pt-16">
        <SectionHeading eyebrow="Categories" title={`${cats.length} categories`} />
        <RevealGroup className="mt-8 grid gap-x-[var(--gutter)] gap-y-7 sm:grid-cols-2 lg:grid-cols-3" step={0.04}>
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
