import Link from "next/link";
import type { Archive } from "@/lib/data";
import type { Weapon } from "@/lib/data/types";
import { SplitStage, type StageTone } from "./Stage";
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
    <SplitStage
      tone={tone}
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
      lead={lead}
      stats={stats}
      media={subject && <StageSubject image={archive.imageFor(subject.id) ?? null} icon={archive.category(subject.categoryId)?.icon ?? ""} light={light} priority split />}
      mediaLink={subject ? { href: `/weapons/${subject.slug}`, label: `View ${subject.name}` } : undefined}
    />
  );
}
