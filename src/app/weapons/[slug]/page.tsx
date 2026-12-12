import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, ArrowRight, ArrowUpRight, ExternalLink, ShieldCheck } from "lucide-react";
import { getArchive } from "@/lib/data";
import type { Weapon } from "@/lib/data/types";
import { Container } from "@/components/ui/Section";
import { Flag } from "@/components/ui/Flag";
import { Chip, EntityBadge, StatusBadge, VerificationBadge } from "@/components/ui/Badges";
import { MediaPanel } from "@/components/viewer/MediaPanel";
import { CompareToggle } from "@/components/weapons/CompareToggle";
import { SectionNav } from "@/components/weapons/SectionNav";
import { WeaponCard } from "@/components/weapons/WeaponCard";
import { categoryLite } from "@/components/home/Sections";
import { Reveal } from "@/components/fx/Reveal";
import { Stage, ArrowDot } from "@/components/ui/Stage";
import { ScrollWords } from "@/components/ui/ScrollWords";
import { WeaponImage } from "@/components/weapons/WeaponImage";
import { StickyCompareBar } from "@/components/weapons/StickyCompareBar";
import { ENTITY_DESCRIPTIONS, ROLE_LABELS, STATUS_LABELS, VERIFICATION_LABELS, formatBytes, formatPeriod } from "@/lib/format";
import { wikimediaThumb } from "@/lib/wikimedia";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export async function generateStaticParams() {
  const archive = await getArchive();
  return archive.weapons.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: PageProps<"/weapons/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const archive = await getArchive();
  const w = archive.weapon(slug);
  if (!w) return {};
  const img = archive.imageFor(w.id);
  const description = w.description.length > 158 ? `${w.description.slice(0, 155).trimEnd()}…` : w.description;
  return {
    title: w.name,
    description,
    alternates: { canonical: `/weapons/${w.slug}` },
    openGraph: {
      title: `${w.name} — THE WEAPON INDEX`,
      description,
      images: img ? [{ url: wikimediaThumb(img.url, 1280, img.width), alt: img.alt }] : undefined,
    },
  };
}

/** Find a disputed note whose key starts with the given field name. */
function disputedFor(w: Weapon, field: string) {
  const key = Object.keys(w.disputed).find((k) => k.toLowerCase().startsWith(field));
  return key ? w.disputed[key] : null;
}

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={i}>{p}</p>
        ))}
    </>
  );
}

function NotDocumented({ label = "Not documented" }: { label?: string }) {
  return <span className="text-smoke">{label}</span>;
}

function DisputedNote({ note }: { note: string | null }) {
  if (!note) return null;
  return (
    <span className="mt-1.5 flex items-start gap-1.5 text-xs leading-snug text-amber">
      <AlertTriangle className="mt-px size-3 shrink-0" aria-hidden />
      <span>
        <span className="font-semibold">Disputed:</span> {note}
      </span>
    </span>
  );
}

export default async function WeaponPage({ params }: PageProps<"/weapons/[slug]">) {
  const { slug } = await params;
  const archive = await getArchive();
  const weapon = archive.weapon(slug);
  if (!weapon) notFound();

  const category = archive.category(weapon.categoryId)!;
  const secondary = weapon.secondaryCategoryIds.map((id) => archive.category(id)).filter((c): c is NonNullable<typeof c> => !!c);
  const countries = weapon.countryIds.map((id) => archive.country(id)).filter((c): c is NonNullable<typeof c> => !!c);
  const makers = weapon.manufacturers
    .map((l) => ({ link: l, m: archive.manufacturer(l.manufacturerId) }))
    .filter((x): x is { link: typeof x.link; m: NonNullable<typeof x.m> } => !!x.m)
    // One entry per company, with every documented role (e.g. designer and manufacturer).
    .reduce<{ m: NonNullable<ReturnType<typeof archive.manufacturer>>; roles: (typeof weapon.manufacturers)[number]["role"][] }[]>((acc, { link, m }) => {
      const hit = acc.find((x) => x.m.id === m.id);
      if (hit) hit.roles.push(link.role);
      else acc.push({ m, roles: [link.role] });
      return acc;
    }, []);
  const image = archive.imageFor(weapon.id);
  const model = archive.modelsFor(weapon.id)[0] ?? null;
  const sources = archive.sourcesFor(weapon);
  const related = archive.related(weapon);
  const sameCategory = archive
    .weaponsInCategory(weapon.categoryId)
    .filter((w) => w.id !== weapon.id && !related.some((r) => r.id === w.id))
    .slice(0, Math.max(0, 4 - related.length));
  const { prev, next } = archive.neighbours(weapon);
  const family = weapon.familyId ? archive.weapons.find((w) => w.id === weapon.familyId) : null;
  const members = archive.weapons.filter((w) => w.familyId === weapon.id);
  const period = formatPeriod(weapon.developmentPeriod);
  const index = archive.weapons.findIndex((w) => w.id === weapon.id) + 1;

  const knownDisputeFields = ["country", "manufacturer", "year", "status", "introduction"];
  const otherDisputes = Object.entries(weapon.disputed).filter(([k]) => !knownDisputeFields.some((f) => k.toLowerCase().startsWith(f)));

  const sections = [
    { id: "overview", label: "Overview" },
    { id: "history", label: "Historical background" },
    { id: "variants", label: weapon.entityType === "family" ? "Members & variants" : "Variants" },
    { id: "origin", label: "Country of origin" },
    { id: "manufacturer", label: "Manufacturer" },
    { id: "related", label: "Related" },
    { id: "references", label: "References" },
    { id: "credits", label: "Media credits" },
  ];

  const rows: { label: string; value: React.ReactNode; note?: string | null }[] = [
    {
      label: "Category",
      value: (
        <span className="flex flex-wrap gap-1.5">
          <Link href={`/category/${category.slug}`} className="underline decoration-white/25 underline-offset-4 hover:text-signal">
            {category.name}
          </Link>
          {secondary.map((c) => (
            <Link key={c.id} href={`/category/${c.slug}`} className="text-ash hover:text-signal">
              · {c.name}
            </Link>
          ))}
        </span>
      ),
    },
    { label: "Classification", value: weapon.classification },
    {
      label: countries.length > 1 ? "Countries of origin" : "Country of origin",
      value: countries.length ? (
        <span className="flex flex-col gap-1">
          {countries.map((c) => (
            <Link key={c.id} href={`/countries/${c.slug}`} className="inline-flex items-center gap-2 hover:text-signal">
              <Flag id={c.id} /> {c.name}
            </Link>
          ))}
          {weapon.historicalOrigin && <span className="text-xs text-smoke">Originated in the {weapon.historicalOrigin}</span>}
        </span>
      ) : (
        <NotDocumented />
      ),
      note: disputedFor(weapon, "country"),
    },
    {
      label: makers.length > 1 ? "Manufacturers" : "Manufacturer",
      value: makers.length ? (
        <span className="flex flex-col gap-1">
          {makers.map(({ roles, m }) => (
            <span key={m.id}>
              <Link href={`/manufacturers/${m.slug}`} className="underline decoration-white/25 underline-offset-4 hover:text-signal">
                {m.name}
              </Link>{" "}
              <span className="text-xs text-smoke">({roles.map((r) => ROLE_LABELS[r]).join(", ")})</span>
            </span>
          ))}
        </span>
      ) : (
        <NotDocumented label="Attribution not confirmed" />
      ),
      note: disputedFor(weapon, "manufacturer"),
    },
    ...(weapon.designers.length ? [{ label: weapon.designers.length > 1 ? "Designers" : "Designer", value: weapon.designers.join(", ") }] : []),
    ...(weapon.cartridge ? [{ label: "Cartridge", value: weapon.cartridge }] : []),
    { label: "Development", value: period ?? <NotDocumented /> },
    { label: "Introduced", value: weapon.introductionYear ?? <NotDocumented />, note: disputedFor(weapon, "year") ?? disputedFor(weapon, "introduction") },
    { label: "Status", value: weapon.status ? STATUS_LABELS[weapon.status] : <NotDocumented />, note: disputedFor(weapon, "status") },
    {
      label: "Record type",
      value: (
        <span>
          {weapon.entityType === "weapon" ? "Individual weapon" : weapon.entityType[0].toUpperCase() + weapon.entityType.slice(1)}
          <span className="block text-xs text-smoke">{ENTITY_DESCRIPTIONS[weapon.entityType]}</span>
        </span>
      ),
    },
  ];

  const light = weapon.domain === "firearms" && image?.backdrop === "plain" && !model;
  const tone = light ? "grey" : weapon.domain === "missiles" ? "blue" : "black";
  const neighbourCards = [prev, next].map((w) => (w ? { w, img: archive.imageFor(w.id) ?? null, icon: archive.category(w.categoryId)?.icon ?? category.icon } : null));

  return (
    <article className="pb-10">
      <Stage
        tone={tone}
        titleAs="h1"
        className="mt-[var(--gutter)] pt-[calc(var(--nav-h)-1rem)] lg:min-h-[calc(100svh-2*var(--gutter))]"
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
                <Link href={`/${weapon.domain}`} className="hover:underline">
                  {weapon.domain === "firearms" ? "Firearms" : "Missile Systems"}
                </Link>
              </li>
              <li aria-hidden>—</li>
              <li>
                <Link href={`/category/${category.slug}`} className="hover:underline">
                  {category.name}
                </Link>
              </li>
            </ol>
          </nav>
        }
        title={weapon.name}
        lead={
          <div className="space-y-1.5 text-base">
            {weapon.aliases.length > 0 && <p>Also known as {weapon.aliases.join(" · ")}</p>}
            {family && (
              <p>
                Part of the{" "}
                <Link href={`/weapons/${family.slug}`} className="font-semibold underline underline-offset-4 hover:no-underline">
                  {family.name}
                </Link>
              </p>
            )}
          </div>
        }
        aside={
          <div className="space-y-3">
            <p>{weapon.classification}</p>
            <div className="flex flex-wrap gap-1.5 md:justify-end">
              <EntityBadge type={weapon.entityType} long />
              <VerificationBadge status={weapon.verification.status} />
              {weapon.status && <StatusBadge status={weapon.status} />}
            </div>
            {countries.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 md:justify-end">
                {countries.map((c) => (
                  <Link key={c.id} href={`/countries/${c.slug}`} className="inline-flex items-center gap-1.5 hover:underline">
                    <Flag id={c.id} /> {c.name}
                  </Link>
                ))}
              </p>
            )}
          </div>
        }
        bodyClassName="flex-col px-0 pb-2"
        cta={
          <div className="pill pill-dark h-12 max-w-full gap-3 pl-5 pr-1.5 text-[0.9375rem]">
            <span className="truncate font-semibold">{weapon.name}</span>
            <CompareToggle slug={weapon.slug} name={weapon.name} size="sm" />
          </div>
        }
      >
        <div className="w-full max-w-[1000px] px-4 sm:px-10">
          <MediaPanel
            className="aspect-[16/10] max-h-[56svh] min-h-[240px]"
            name={weapon.name}
            icon={category.icon}
            bare={light}
            image={image ? { url: image.url, width: image.width, height: image.height, alt: image.alt, backdrop: image.backdrop } : null}
            model={model ? { url: model.url, title: model.title, presets: model.presets } : null}
          />
          <p className="mt-3 text-center text-xs leading-relaxed text-white/80">
            {model ? (
              <>
                3D model: “{model.title}” by {model.creator}, {model.license}.{" "}
                <a href="#credits" className="underline underline-offset-2">
                  Full credit
                </a>
              </>
            ) : image ? (
              <>
                Photo: {image.creator} ·{" "}
                {image.licenseUrl ? (
                  <a href={image.licenseUrl} target="_blank" rel="noreferrer license" className="underline underline-offset-2">
                    {image.license}
                  </a>
                ) : (
                  image.license
                )}{" "}
                · via{" "}
                <a href={image.filePage} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                  Wikimedia Commons
                </a>
              </>
            ) : (
              "No freely licensed photograph of this weapon could be found."
            )}
          </p>
        </div>
      </Stage>

      {/* Statement */}
      <Container className="py-20 sm:py-32">
        <ScrollWords text={weapon.description} className="mx-auto max-w-5xl text-center display-lg text-white" />
      </Container>

      {/* Fact sheet */}
      <section aria-labelledby="facts-title" className="mx-[var(--gutter)] rounded-md bg-[#121212] px-6 py-10 sm:px-10 sm:py-14">
        <div className="mx-auto max-w-5xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="facts-title" className="display-md text-white">
              The record
            </h2>
            <span className="text-sm font-medium text-smoke">
              No. {String(index).padStart(3, "0")} · {category.name}
            </span>
          </div>
          <dl className="mt-8 grid gap-x-12 lg:grid-cols-2">
            {rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[minmax(0,8.5rem)_1fr] gap-4 border-t border-white/10 py-4 text-[0.9375rem] sm:grid-cols-[10rem_1fr]">
                <dt className="font-medium text-smoke">{r.label}</dt>
                <dd className="text-white">
                  {r.value}
                  <DisputedNote note={r.note ?? null} />
                </dd>
              </div>
            ))}
          </dl>

          {otherDisputes.length > 0 && (
            <div className="mt-6 rounded-md bg-amber/10 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-amber">
                <AlertTriangle className="size-4" aria-hidden /> Disputed or uncertain
              </div>
              <ul className="mt-2 space-y-1.5 text-sm text-ash">
                {otherDisputes.map(([k, v]) => (
                  <li key={k}>
                    <span className="capitalize text-white">{k.replace(/[-_]/g, " ")}:</span> {v}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <CompareToggle slug={weapon.slug} name={weapon.name} />
            {weapon.wikipedia && (
              <a
                href={`https://en.wikipedia.org/wiki/${encodeURIComponent(weapon.wikipedia.replace(/ /g, "_"))}`}
                target="_blank"
                rel="noreferrer"
                className="pill h-11 bg-white/[0.07] px-5 text-sm text-white hover:bg-white/15"
              >
                Wikipedia <ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Sections */}
      <Container className="mt-16 sm:mt-24">
        <div className="mx-auto max-w-5xl">
          <SectionNav sections={sections} />
          <Section id="overview" n={1} title="Overview">
            <div className="prose-twi">
              <p>{weapon.description}</p>
              <p>
                {weapon.name} is catalogued as {weapon.entityType === "weapon" ? "an individual weapon" : `a weapon ${weapon.entityType}`} in the{" "}
                <Link href={`/category/${category.slug}`}>{category.name}</Link> category
                {secondary.length > 0 && <> and is also listed under {secondary.map((c) => c.name).join(" and ")}</>}. Its classification is {weapon.classification.toLowerCase()}.
              </p>
            </div>
          </Section>

          <Section id="history" n={2} title="Historical background">
            <div className="prose-twi">
              <Paragraphs text={weapon.historicalOverview} />
            </div>
          </Section>

          <Section id="variants" n={3} title={sections[2].label}>
            {weapon.variants.length === 0 && members.length === 0 ? (
              <p className="text-sm text-smoke">No variants are recorded for this entry.</p>
            ) : (
              <ul className="grid gap-[var(--gutter)] sm:grid-cols-2">
                {members.map((m) => (
                  <li key={m.id} className="rounded-md bg-graphite p-5">
                    <Link href={`/weapons/${m.slug}`} className="group flex items-center justify-between gap-3 text-lg font-bold tracking-[-0.03em] text-white">
                      {m.name} <ArrowDot />
                    </Link>
                    <p className="mt-1 text-sm text-smoke">Family member · {m.classification}</p>
                  </li>
                ))}
                {weapon.variants.map((v) => {
                  const linked = v.linkedWeaponId ? archive.weapons.find((w) => w.id === v.linkedWeaponId) : null;
                  if (linked && members.some((m) => m.id === linked.id)) return null;
                  return (
                    <li key={v.id} className="rounded-md bg-graphite p-5">
                      {linked ? (
                        <Link href={`/weapons/${linked.slug}`} className="group flex items-center justify-between gap-3 text-lg font-bold tracking-[-0.03em] text-white">
                          {v.name} <ArrowDot />
                        </Link>
                      ) : (
                        <span className="text-lg font-bold tracking-[-0.03em] text-white">{v.name}</span>
                      )}
                      {v.note && <p className="mt-1.5 text-sm leading-relaxed text-ash">{v.note}</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>

          <Section id="origin" n={4} title={countries.length > 1 ? "Countries of origin" : "Country of origin"}>
            {weapon.historicalOrigin && (
              <p className="mb-5 text-base text-ash">
                Developed in the <span className="text-white">{weapon.historicalOrigin}</span>; listed here under its modern successor state{countries.length > 1 ? "s" : ""}.
              </p>
            )}
            <div className="grid gap-[var(--gutter)] sm:grid-cols-2">
              {countries.map((c) => (
                <Link key={c.id} href={`/countries/${c.slug}`} className="group rounded-md bg-graphite p-5 transition-colors hover:bg-gunmetal">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-3">
                      <Flag id={c.id} className="h-5 w-[30px]" />
                      <span className="text-lg font-bold tracking-[-0.03em] text-white">{c.name}</span>
                    </span>
                    <ArrowDot />
                  </div>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ash">{c.overview}</p>
                  <p className="mt-3 text-xs font-medium text-smoke">{archive.countryCount(c.id)} records</p>
                </Link>
              ))}
            </div>
            <DisputedNote note={disputedFor(weapon, "country")} />
          </Section>

          <Section id="manufacturer" n={5} title={makers.length > 1 ? "Manufacturers" : "Manufacturer"}>
            {makers.length === 0 ? (
              <p className="text-base text-ash">
                The designer or producer of this {weapon.entityType} could not be confirmed from the sources used, so no manufacturer is linked.
              </p>
            ) : (
              <div className="grid gap-[var(--gutter)] sm:grid-cols-2">
                {makers.map(({ roles, m }) => (
                  <div key={m.id} className="flex flex-col rounded-md bg-graphite p-5">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/manufacturers/${m.slug}`} className="text-lg font-bold tracking-[-0.03em] text-white hover:underline">
                        {m.name}
                      </Link>
                      <span className="flex flex-wrap justify-end gap-1">
                        {roles.map((r) => (
                          <Chip key={r}>{ROLE_LABELS[r]}</Chip>
                        ))}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-smoke">
                      <Flag id={m.countryId} /> {archive.country(m.countryId)?.name}
                      {m.founded && <span>· Founded {m.founded}</span>}
                    </div>
                    <p className="mt-3 line-clamp-4 flex-1 text-sm leading-relaxed text-ash">{m.overview}</p>
                    <div className="mt-4 flex items-center gap-2">
                      <Link href={`/manufacturers/${m.slug}`} className="pill pill-volt h-9 px-4 text-sm">
                        {archive.manufacturerCount(m.id)} records <ArrowRight className="size-3.5" aria-hidden />
                      </Link>
                      {m.website && (
                        <a href={m.website} target="_blank" rel="noreferrer" className="pill h-9 bg-white/[0.07] px-4 text-sm text-white hover:bg-white/15">
                          Website <ExternalLink className="size-3" aria-hidden />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <DisputedNote note={disputedFor(weapon, "manufacturer")} />
          </Section>

          <Section id="related" n={6} title="Related records">
            {related.length > 0 && <p className="mb-5 text-base text-ash">Linked through family, variant or documented relationships.</p>}
            <div className="grid gap-x-[var(--gutter)] gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
              {[...related, ...sameCategory].slice(0, 6).map((w) => (
                <WeaponCard key={w.id} weapon={archive.summary(w)} category={categoryLite(archive.category(w.categoryId)!)} />
              ))}
            </div>
            {related.length === 0 && sameCategory.length > 0 && <p className="mt-4 text-sm text-smoke">No direct relationships are recorded; shown are other records in {category.name}.</p>}
          </Section>

          <Section id="references" n={7} title="References & sources">
            <ol className="space-y-3">
              {sources.map((s, i) => (
                <li key={s.id} className="grid grid-cols-[2rem_1fr] gap-2 text-[0.9375rem]">
                  <span className="tabular-nums text-smoke">[{i + 1}]</span>
                  <span>
                    <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-white underline decoration-white/30 underline-offset-4 hover:text-signal">
                      {s.title}
                    </a>
                    <span className="text-ash">
                      {" "}
                      — {s.publisher}
                      {s.accessed && <> · accessed {s.accessed}</>}
                    </span>
                    <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-xs text-ash">{s.type}</span>
                  </span>
                </li>
              ))}
            </ol>

            <div className="mt-8 rounded-md bg-graphite p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <ShieldCheck className="size-5 text-signal" aria-hidden /> Verification
                </div>
                <VerificationBadge status={weapon.verification.status} />
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[9rem_1fr]">
                <dt className="text-smoke">Status</dt>
                <dd className="text-white">{VERIFICATION_LABELS[weapon.verification.status]}</dd>
                <dt className="text-smoke">Method</dt>
                <dd className="text-ash">{weapon.verification.method}</dd>
                {weapon.verification.matched.length > 0 && (
                  <>
                    <dt className="text-smoke">Fields confirmed</dt>
                    <dd className="flex flex-wrap gap-1.5">
                      {weapon.verification.matched.map((m) => (
                        <Chip key={m} tone="signal">
                          {m}
                        </Chip>
                      ))}
                    </dd>
                  </>
                )}
                {weapon.verification.checked && (
                  <>
                    <dt className="text-smoke">Last checked</dt>
                    <dd className="tabular-nums text-ash">{weapon.verification.checked}</dd>
                  </>
                )}
                {weapon.verification.notes && (
                  <>
                    <dt className="text-smoke">Notes</dt>
                    <dd className="text-ash">{weapon.verification.notes}</dd>
                  </>
                )}
              </dl>
              <Link href="/about#methodology" className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-signal hover:underline">
                How verification works <ArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            </div>
          </Section>

          <Section id="credits" n={8} title="Media credits">
            <div className="grid gap-[var(--gutter)] sm:grid-cols-2">
              <div className="rounded-md bg-graphite p-5 text-sm">
                <div className="text-base font-bold text-white">Photograph</div>
                {image ? (
                  <dl className="mt-3 space-y-1.5 text-ash">
                    <div>
                      <dt className="sr-only">File</dt>
                      <dd>
                        <a href={image.filePage} target="_blank" rel="noreferrer" className="break-all text-white underline decoration-white/30 underline-offset-4 hover:text-signal">
                          {image.fileName.replace(/_/g, " ")}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="inline text-smoke">Author: </dt>
                      <dd className="inline">{image.creator}</dd>
                    </div>
                    <div>
                      <dt className="inline text-smoke">Licence: </dt>
                      <dd className="inline">
                        {image.licenseUrl ? (
                          <a href={image.licenseUrl} target="_blank" rel="noreferrer license" className="underline decoration-white/30 underline-offset-4 hover:text-white">
                            {image.license}
                          </a>
                        ) : (
                          image.license
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline text-smoke">Source: </dt>
                      <dd className="inline">
                        Wikimedia Commons, displayed as a resized thumbnail{image.backdrop === "plain" ? "; its white backdrop is blended into the page colour" : " (no other changes)"}
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-ash">No freely licensed photograph is available.</p>
                )}
              </div>
              <div className="rounded-md bg-graphite p-5 text-sm">
                <div className="text-base font-bold text-white">3D model</div>
                {model ? (
                  <dl className="mt-3 space-y-1.5 text-ash">
                    <div>
                      <dd>
                        <a href={model.sourceUrl} target="_blank" rel="noreferrer" className="text-white underline decoration-white/30 underline-offset-4 hover:text-signal">
                          {model.title}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="inline text-smoke">Creator: </dt>
                      <dd className="inline">
                        {model.creatorUrl ? (
                          <a href={model.creatorUrl} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-4">
                            {model.creator}
                          </a>
                        ) : (
                          model.creator
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline text-smoke">Licence: </dt>
                      <dd className="inline">
                        <a href={model.licenseUrl} target="_blank" rel="noreferrer license" className="underline decoration-white/30 underline-offset-4">
                          {model.license}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt className="inline text-smoke">Source: </dt>
                      <dd className="inline">{model.source}</dd>
                    </div>
                    {model.modifications && (
                      <div>
                        <dt className="inline text-smoke">Changes: </dt>
                        <dd className="inline">{model.modifications}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="inline text-smoke">File: </dt>
                      <dd className="inline tabular-nums">{formatBytes(model.fileSizeBytes)} GLB</dd>
                    </div>
                  </dl>
                ) : (
                  <p className="mt-3 text-ash">
                    No licensed 3D model of this weapon has been added. The archive never substitutes a generic or unrelated model.{" "}
                    <Link href="/about#add-models" className="text-signal hover:underline">
                      How to add one
                    </Link>
                  </p>
                )}
              </div>
            </div>
          </Section>
        </div>
      </Container>

      {/* Prev / next bento */}
      <nav aria-label={`More ${category.name}`} className="mx-[var(--gutter)] mt-16 grid gap-[var(--gutter)] sm:grid-cols-2">
        {neighbourCards.map((n, i) =>
          n ? (
            <Link key={n.w.id} href={`/weapons/${n.w.slug}`} className="group stage stage-grey surface-light relative flex min-h-[340px] flex-col p-6 sm:min-h-[420px] sm:p-8">
              <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-soft">
                {i === 0 && <ArrowLeft className="size-4" aria-hidden />}
                {i === 0 ? "Previous" : "Next"} in {category.shortName}
                {i === 1 && <ArrowRight className="size-4" aria-hidden />}
              </span>
              <span className="mt-2 display-md text-ink">{n.w.name}</span>
              <WeaponImage
                image={n.img}
                icon={n.icon}
                surface="well"
                sizes="(min-width: 640px) 45vw, 90vw"
                className={cn("absolute inset-x-6 bottom-6 top-[38%] sm:inset-x-8", n.img?.backdrop === "plain" ? "" : "rounded-[0.75rem]")}
                imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
              />
            </Link>
          ) : (
            <div key={i} className="hidden sm:block" />
          ),
        )}
      </nav>

      <StickyCompareBar slug={weapon.slug} name={weapon.name} />
    </article>
  );
}

function Section({ id, n, title, children }: { id: string; n: number; title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-40 border-b border-white/10 py-14 last:border-b-0">
        <div className="mb-7 flex items-center gap-3">
          <span className="grid h-7 min-w-9 place-items-center rounded-full bg-white/10 px-2 text-xs font-bold tabular-nums text-white">{String(n).padStart(2, "0")}</span>
          <h2 id={`${id}-title`} className="display-md text-white">
            {title}
          </h2>
        </div>
        {children}
      </section>
    </Reveal>
  );
}
