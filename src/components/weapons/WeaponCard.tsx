"use client";

import Link from "next/link";
import { Check, Plus } from "lucide-react";
import type { WeaponSummary } from "@/lib/data/types";
import { useCompare } from "@/lib/compare-store";
import { WeaponImage } from "./WeaponImage";
import { Flag } from "@/components/ui/Flag";
import { Chip, VerificationBadge } from "@/components/ui/Badges";
import { ArrowDot } from "@/components/ui/Stage";
import { ENTITY_SHORT } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface CategoryLite {
  id: string;
  name: string;
  shortName: string;
  code: string;
  accent: string;
  icon: string;
}

interface Props {
  weapon: WeaponSummary;
  category: CategoryLite;
  /** Position in a list (kept for callers; not displayed) */
  index?: number;
  priority?: boolean;
  variant?: "grid" | "list";
}

function metaLine(weapon: WeaponSummary) {
  const year = weapon.introductionYear ?? weapon.developmentStart;
  const country = weapon.countryNames[0] ?? weapon.historicalOrigin ?? "Origin not recorded";
  const more = weapon.countryNames.length > 1 ? ` +${weapon.countryNames.length - 1}` : "";
  return `${country}${more} · ${year ?? "Undated"}`;
}

function CompareButton({ weapon, className }: { weapon: WeaponSummary; className?: string }) {
  const compare = useCompare();
  const inCompare = compare.has(weapon.slug);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        compare.toggle(weapon.slug);
      }}
      disabled={!inCompare && compare.full}
      aria-pressed={inCompare}
      aria-label={inCompare ? `Remove ${weapon.name} from comparison` : `Add ${weapon.name} to comparison`}
      title={!inCompare && compare.full ? "Comparison is full (4)" : inCompare ? "Remove from comparison" : "Add to comparison"}
      className={cn(
        "relative z-10 grid size-9 place-items-center rounded-full transition-colors after:absolute after:-inset-1 after:content-[''] disabled:cursor-not-allowed disabled:opacity-40",
        inCompare ? "bg-signal text-black" : "pill-dark text-white hover:bg-black",
        className,
      )}
    >
      {inCompare ? <Check className="size-4" /> : <Plus className="size-4" />}
    </button>
  );
}

export function WeaponCard({ weapon, category, priority, variant = "grid" }: Props) {
  const href = `/weapons/${weapon.slug}`;

  if (variant === "list") {
    return (
      <article className="group relative flex items-center gap-4 rounded-md bg-graphite p-2.5 pr-4 transition-colors hover:bg-gunmetal sm:gap-5">
        <div className="well surface-light relative h-20 w-28 shrink-0 rounded-[0.75rem] sm:w-36">
          <WeaponImage image={weapon.image} icon={category.icon} surface="well" sizes="144px" className="absolute inset-0" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs font-medium text-smoke">
            <span>{category.code}</span>
            <span aria-hidden>·</span>
            <span className="truncate">{category.name}</span>
          </div>
          <h3 className="mt-0.5 truncate text-lg font-bold tracking-[-0.03em] text-white">
            <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {weapon.name}
            </Link>
          </h3>
          <p className="mt-0.5 hidden truncate text-sm text-ash md:block">{weapon.classification}</p>
        </div>
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {weapon.countryIds.slice(0, 3).map((c, i) => (
            <Flag key={c} id={c} name={weapon.countryNames[i]} />
          ))}
        </div>
        <div className="hidden w-14 shrink-0 text-right tabular-nums text-ash sm:block">{weapon.introductionYear ?? weapon.developmentStart ?? "—"}</div>
        <div className="hidden shrink-0 xl:block">
          <VerificationBadge status={weapon.verification} compact />
        </div>
        <CompareButton weapon={weapon} />
        <ArrowDot className="hidden sm:grid" />
      </article>
    );
  }

  return (
    <article className="group relative flex h-full flex-col">
      <div className="well surface-light relative aspect-square">
        <WeaponImage
          image={weapon.image}
          icon={category.icon}
          priority={priority}
          surface="well"
          sizes="(min-width: 1280px) 31vw, (min-width: 640px) 48vw, 100vw"
          className="absolute inset-0"
          imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.045]"
        />
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <Chip tone="steel">{category.code}</Chip>
          {weapon.hasModel && <Chip tone="signal">3D</Chip>}
          {weapon.entityType !== "weapon" && <Chip className="bg-flare text-black">{ENTITY_SHORT[weapon.entityType]}</Chip>}
        </div>
        <div className="absolute right-3 top-3">
          <CompareButton weapon={weapon} />
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <h3 className="truncate text-base font-bold tracking-[-0.03em] text-white">
            <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {weapon.name}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-base text-ash">{metaLine(weapon)}</p>
        </div>
        <ArrowDot className="mt-1" />
      </div>
    </article>
  );
}
