import Link from "next/link";
import type { Archive } from "@/lib/data";
import type { Weapon } from "@/lib/data/types";
import { Stage, StageCta, type StageTone } from "./Stage";
import { StageSubject, pickSubject } from "./StageSubject";
import type { Crumb } from "./PageHero";

/**
 * Page-opening stage for a group of records (country, manufacturer): breadcrumb,
 * headline, short lede, headline numbers and one record from the group as the subject.
 */
export function StageHero({
  archive,
  crumbs,
  title,
  lead,
  stats,
  records,
  tone = "grey",
}: {
  archive: Archive;
  crumbs: Crumb[];
  title: React.ReactNode;
  lead?: React.ReactNode;
  stats: { label: string; value: React.ReactNode }[];
  records: Weapon[];
  tone?: StageTone;
}) {
  const light = tone === "grey" || tone === "volt";
  const subject = pickSubject(archive, records, light);
  return (
    <Stage
      tone={tone}
      titleAs="h1"
      className="mt-[var(--gutter)] min-h-[600px] pt-[calc(var(--nav-h)-1rem)] lg:min-h-[780px]"
      eyebrow={
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5">
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1.5">
                {i > 0 && <span aria-hidden>—</span>}
                {c.href ? (
                  <Link href={c.href} className="hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      }
      title={title}
      lead={lead && <div className="max-w-xl text-base leading-relaxed">{lead}</div>}
      aside={
        <dl className="flex gap-6 md:justify-end">
          {stats.map((s) => (
            <div key={s.label}>
              <dd className="text-3xl font-bold tracking-[-0.04em] tabular-nums">{s.value}</dd>
              <dt className="text-xs font-medium opacity-75">{s.label}</dt>
            </div>
          ))}
        </dl>
      }
      bodyClassName="min-h-[280px]"
      cta={subject && <StageCta label={subject.name} href={`/weapons/${subject.slug}`} action="view" />}
    >
      {subject && <StageSubject image={archive.imageFor(subject.id) ?? null} icon={archive.category(subject.categoryId)?.icon ?? ""} light={light} priority />}
    </Stage>
  );
}
