import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getArchive } from "@/lib/data";
import { Explore } from "@/components/explore/Explore";
import { exploreProps } from "@/components/explore/explore-data";
import { Container } from "@/components/ui/Section";
import { Stage, StageCta } from "@/components/ui/Stage";
import { StageSubject, pickSubject } from "@/components/ui/StageSubject";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  const archive = await getArchive();
  return archive.categories.map((c) => ({ slug: c.slug }));
}

export const dynamicParams = false;

async function load(slug: string) {
  const archive = await getArchive();
  const category = archive.categories.find((c) => c.slug === slug);
  return { archive, category };
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { category } = await load(slug);
  if (!category) return {};
  return { title: category.name, description: category.description };
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const { archive, category } = await load(slug);
  if (!category) notFound();

  const weapons = archive.weaponsInCategory(category.id);
  const primaryList = weapons.filter((w) => w.categoryId === category.id);
  const primary = primaryList.length;
  const countries = new Set(weapons.flatMap((w) => w.countryIds)).size;
  const siblings = archive.categoriesIn(category.domain);
  const domainLabel = category.domain === "firearms" ? "Firearms" : "Missile Systems";
  const light = category.domain === "firearms";
  const subject = pickSubject(archive, primaryList.length ? primaryList : weapons, light);

  return (
    <>
      <Stage
        tone={light ? "grey" : "blue"}
        titleAs="h1"
        className="mt-[var(--gutter)] min-h-[600px] pt-[calc(var(--nav-h)-1rem)] lg:min-h-[760px]"
        eyebrow={
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:underline">
                  Home
                </Link>
              </li>
              <li aria-hidden>—</li>
              <li>
                <Link href={`/${category.domain}`} className="hover:underline">
                  {domainLabel}
                </Link>
              </li>
              <li aria-hidden>—</li>
              <li aria-current="page">{category.name}</li>
            </ol>
          </nav>
        }
        title={category.name}
        lead={
          <div className="max-w-xl text-base leading-relaxed">
            <p>{category.description}</p>
            {weapons.length > primary && (
              <p className="mt-2 text-sm opacity-80">
                {primary} records are catalogued primarily here; {weapons.length - primary} more list it as a secondary category.
              </p>
            )}
          </div>
        }
        aside={
          <dl className="flex gap-6 md:justify-end">
            {[
              ["Records", weapons.length],
              ["Countries", countries],
            ].map(([k, v]) => (
              <div key={k}>
                <dd className="text-3xl font-bold tracking-[-0.04em] tabular-nums">{v}</dd>
                <dt className="text-xs font-medium opacity-75">{k}</dt>
              </div>
            ))}
          </dl>
        }
        bodyClassName="min-h-[280px]"
        cta={subject && <StageCta label={subject.name} href={`/weapons/${subject.slug}`} action="view" />}
      >
        {subject && <StageSubject image={archive.imageFor(subject.id) ?? null} icon={category.icon} light={light} priority />}
      </Stage>

      <Container className="pt-8">
        <nav aria-label={`Other ${domainLabel.toLowerCase()} categories`} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
          {siblings.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              aria-current={c.id === category.id ? "page" : undefined}
              className={cn("pill h-11 shrink-0 px-4 text-sm", c.id === category.id ? "pill-volt" : "bg-white/[0.07] text-white hover:bg-white/15")}
            >
              {c.name} <span className={c.id === category.id ? "text-black/60" : "text-smoke"}>{archive.categoryCount(c.id)}</span>
            </Link>
          ))}
        </nav>
      </Container>
      <Container className="py-6">
        <Explore {...exploreProps(archive, { categoryId: category.id })} />
      </Container>
    </>
  );
}
