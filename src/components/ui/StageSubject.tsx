import Link from "next/link";
import type { Archive } from "@/lib/data";
import type { Weapon, WeaponImage as WeaponImageData } from "@/lib/data/types";
import { WeaponImage } from "@/components/weapons/WeaponImage";
import { ArrowDot } from "./Stage";

type Img = Pick<WeaponImageData, "url" | "width" | "height" | "alt" | "backdrop"> | null;

/**
 * Picks the record to feature on a stage from a list, using only what the data says:
 * featured records first, then (for light stages) photos on a plain backdrop.
 */
export function pickSubject(archive: Archive, list: Weapon[], preferPlain: boolean): Weapon | null {
  const img = (w: Weapon) => archive.imageFor(w.id);
  const score = (w: Weapon) => (img(w) ? 10 : 0) + (preferPlain && img(w)?.backdrop === "plain" ? 4 : 0) + (w.featured ? 2 : 0);
  return [...list].sort((a, b) => score(b) - score(a))[0] ?? null;
}

/**
 * The subject in the middle of a stage. On light stages a plain-backdrop photo is
 * blended so the weapon floats; anything else sits in a rounded photo frame.
 */
export function StageSubject({ image, icon, light, priority }: { image: Img; icon: string; light: boolean; priority?: boolean }) {
  if (light && (!image || image.backdrop === "plain")) {
    return (
      <WeaponImage
        image={image}
        icon={icon}
        surface="well"
        priority={priority}
        sizes="(min-width: 1024px) 70vw, 100vw"
        className="absolute inset-x-[4%] inset-y-0 sm:inset-x-[12%]"
      />
    );
  }
  const plain = image?.backdrop === "plain";
  return (
    <div className="relative mx-5 aspect-[16/10] w-full max-w-[920px] overflow-hidden rounded-md shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10 sm:mx-10">
      <WeaponImage
        image={image}
        icon={icon}
        surface={plain ? "well" : "dark"}
        fit={plain ? "contain" : "cover"}
        priority={priority}
        sizes="(min-width: 1024px) 920px, 100vw"
        className={plain ? "well absolute inset-0 rounded-none" : "absolute inset-0 bg-black"}
      />
      {image && !plain && (
        <span className="absolute bottom-3 left-3 max-w-[80%] truncate rounded-full bg-black/60 px-3 py-1 text-xs text-white/85 backdrop-blur">{image.alt}</span>
      )}
    </div>
  );
}

/** Shop-style tile: light image well, count badge, bold caption and a neon arrow. */
export function CategoryTile({ href, name, note, count, image, icon }: { href: string; name: string; note?: string; count: number; image: Img; icon: string }) {
  return (
    <Link href={href} className="group block rounded-md">
      <div className="well surface-light relative aspect-[4/3] overflow-hidden">
        <WeaponImage
          image={image}
          icon={icon}
          surface="well"
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          className="absolute inset-0"
          imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.045]"
        />
        <span className="absolute left-3 top-3 rounded-full bg-volt px-2.5 py-1 text-xs font-semibold text-white">
          {count} {count === 1 ? "record" : "records"}
        </span>
      </div>
      <div className="mt-3 flex items-start justify-between gap-3 px-1">
        <div className="min-w-0">
          <h3 className="text-base font-bold tracking-[-0.03em] text-white">{name}</h3>
          {note && <p className="mt-0.5 line-clamp-1 text-sm text-smoke">{note}</p>}
        </div>
        <ArrowDot />
      </div>
    </Link>
  );
}
