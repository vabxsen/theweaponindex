import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Archive } from "@/lib/data";
import type { Category, Weapon } from "@/lib/data/types";
import type { CategoryLite } from "@/components/weapons/WeaponCard";
import { WeaponImage } from "@/components/weapons/WeaponImage";
import { Stage, StageCta } from "@/components/ui/Stage";
import { Marquee } from "@/components/ui/Marquee";
import { Flag } from "@/components/ui/Flag";
import { cn } from "@/lib/utils";

export const categoryLite = (c: Category): CategoryLite => ({ id: c.id, name: c.name, shortName: c.shortName, code: c.code, accent: c.accent, icon: c.icon });

/* ── Selection helpers: everything shown is chosen from the data ── */

function showcase(archive: Archive) {
  const plain = (w: Weapon) => archive.imageFor(w.id)?.backdrop === "plain";
  const withImage = (w: Weapon) => !!archive.imageFor(w.id);
  const featured = archive.featured();
  const rest = archive.weapons.filter((w) => !w.featured);
  const ordered = [...featured, ...rest];

  const used = new Set<string>();
  const take = (pred: (w: Weapon) => boolean) => {
    const w = ordered.find((x) => !used.has(x.id) && pred(x));
    if (w) used.add(w.id);
    return w ?? null;
  };

  const heroA = take((w) => w.domain === "firearms" && plain(w));
  const heroB = take((w) => w.domain === "firearms" && plain(w) && w.categoryId !== heroA?.categoryId);
  const spotlight = take((w) => w.domain === "firearms" && plain(w));
  const missile = take((w) => w.domain === "missiles" && withImage(w));
  const pairA = take((w) => w.domain === "firearms" && plain(w) && w.categoryId !== spotlight?.categoryId);
  const pairB = take((w) => w.domain === "firearms" && plain(w) && w.categoryId !== pairA?.categoryId);
  return { heroA, heroB, spotlight, missile, pairA, pairB };
}

function img(archive: Archive, w: Weapon | null) {
  return w ? (archive.imageFor(w.id) ?? null) : null;
}

/* ── Hero ───────────────────────────────────────────────────── */
export function HomeHero({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const { heroA, heroB } = showcase(archive);
  const lead = heroA ?? heroB;
  return (
    <Stage
      tone="sky"
      titleAs="h1"
      className="mt-[var(--gutter)] min-h-[640px] pt-[calc(var(--nav-h)-1rem)] lg:h-[calc(100svh-2*var(--gutter))]"
      title={
        <>
          The world&rsquo;s arsenal,
          <br /> indexed.
        </>
      }
      lead={
        <ul className="display-md">
          {[
            { href: "/firearms", label: "Firearms" },
            { href: "/missiles", label: "Missiles" },
          ].map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="group inline-flex items-center gap-2 text-white/75 transition-colors hover:text-white">
                <ArrowRight className="size-[0.7em] transition-transform group-hover:translate-x-1" aria-hidden />
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      }
      aside={
        <p>
          Explore {s.weapons} firearms and missile systems from {s.countries} countries — sourced, cross-checked and openly licensed.
        </p>
      }
      cta={lead && <StageCta label={lead.name} href={`/weapons/${lead.slug}`} action="view" />}
      bodyClassName="min-h-[380px]"
    >
      {heroA && (
        <WeaponImage
          image={img(archive, heroA)}
          icon=""
          surface="well"
          priority
          sizes="(min-width: 1024px) 50vw, 90vw"
          className="absolute -left-[4%] top-0 h-[52%] w-[108%] sm:-top-[6%] sm:left-[3%] sm:h-[86%] sm:w-[50%]"
          imgClassName="-rotate-[9deg] animate-[float-a_7s_ease-in-out_infinite]"
        />
      )}
      {heroB && (
        <WeaponImage
          image={img(archive, heroB)}
          icon=""
          surface="well"
          priority
          sizes="(min-width: 1024px) 50vw, 90vw"
          className="absolute -right-[4%] bottom-0 h-[52%] w-[108%] sm:-bottom-[4%] sm:right-[3%] sm:h-[86%] sm:w-[50%]"
          imgClassName="rotate-[7deg] animate-[float-a_8s_ease-in-out_-3s_infinite]"
        />
      )}
    </Stage>
  );
}

/* ── Scrolling statement band ───────────────────────────────── */
export function StatementBand({ children }: { children: React.ReactNode }) {
  return <Marquee className="my-6 text-white sm:my-10">{children}</Marquee>;
}

/* ── Firearm spotlight (grey stage) ─────────────────────────── */
export function FirearmSpotlight({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const { spotlight } = showcase(archive);
  const firearmCats = archive.categoriesIn("firearms").filter((c) => archive.categoryCount(c.id) > 0).length;
  if (!spotlight) return null;
  return (
    <Stage
      tone="grey"
      className="min-h-[620px] lg:min-h-[845px]"
      title={
        <>
          Every rifle, pistol and launcher
          <br className="hidden sm:block" /> – in one index.
        </>
      }
      aside={
        <p>
          {s.firearms} firearms across {firearmCats} categories, each with its sources.
        </p>
      }
      cta={<StageCta label={spotlight.name} href={`/weapons/${spotlight.slug}`} />}
    >
      <WeaponImage
        image={img(archive, spotlight)}
        icon=""
        surface="well"
        sizes="(min-width: 1024px) 70vw, 100vw"
        className="absolute inset-x-[4%] top-0 bottom-0 sm:inset-x-[12%]"
        imgClassName="transition-transform duration-[1.2s] ease-[var(--ease-out-expo)] hover:scale-[1.03]"
      />
    </Stage>
  );
}

/* ── Missile spotlight (blue stage) ─────────────────────────── */
export function MissileSpotlight({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const { missile } = showcase(archive);
  if (!missile) return null;
  const image = img(archive, missile);
  return (
    <Stage
      tone="blue"
      className="mt-[var(--gutter)] min-h-[640px] lg:min-h-[860px]"
      eyebrow={
        <span className="flex items-center gap-2">
          Missiles <span aria-hidden>×</span> {s.missiles} records
        </span>
      }
      title={
        <>
          Mapped. Sourced.
          <br /> Explained.
        </>
      }
      aside={<p>From shoulder-fired interceptors to strategic systems — classification and history, never performance data.</p>}
      cta={<StageCta label={missile.name} href={`/weapons/${missile.slug}`} />}
    >
      <div className="relative mx-5 aspect-[16/10] w-full max-w-[960px] overflow-hidden rounded-md shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10 sm:mx-10">
        <WeaponImage image={image} icon="" fit="cover" sizes="(min-width: 1024px) 960px, 100vw" className="absolute inset-0 bg-black" />
        {image && (
          <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 text-xs text-white/85 backdrop-blur">
            {image.alt}
          </span>
        )}
      </div>
    </Stage>
  );
}

/* ── Two-up bento: Compare + Countries ──────────────────────── */
export function FeatureBento({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const { pairA, pairB } = showcase(archive);
  const countries = archive.representedCountries().slice(0, 9);
  return (
    <div className="mx-[var(--gutter)] mt-[var(--gutter)] grid gap-[var(--gutter)] md:grid-cols-2">
      <Stage
        tone="grey"
        titleAs="h2"
        className="mx-0 min-h-[560px] lg:min-h-[665px]"
        title={
          <>
            Compare
            <br /> up to four.
          </>
        }
        aside={<p>Side by side</p>}
        cta={<StageCta label="Compare" href="/compare" action="open" />}
      >
        {pairA && (
          <WeaponImage
            image={img(archive, pairA)}
            icon=""
            surface="well"
            sizes="(min-width: 768px) 40vw, 90vw"
            className="absolute left-[4%] top-[2%] h-[58%] w-[80%]"
            imgClassName="-rotate-[12deg]"
          />
        )}
        {pairB && (
          <WeaponImage
            image={img(archive, pairB)}
            icon=""
            surface="well"
            sizes="(min-width: 768px) 40vw, 90vw"
            className="absolute bottom-0 right-[4%] h-[58%] w-[80%]"
            imgClassName="rotate-[8deg]"
          />
        )}
      </Stage>
      <Stage
        tone="grey"
        titleAs="h2"
        className="mx-0 min-h-[560px] lg:min-h-[665px]"
        title={
          <>
            {s.countries} countries.
            <br /> One index.
          </>
        }
        aside={<p>By origin</p>}
        cta={<StageCta label="Countries" href="/countries" action="browse" />}
      >
        <ul className="grid grid-cols-3 gap-3 px-8 sm:gap-4">
          {countries.map(({ country, count }, i) => (
            <li key={country.id} className={cn("transition-transform duration-500 hover:-translate-y-1", ["-rotate-6", "rotate-3", "-rotate-2", "rotate-6", "-rotate-3", "rotate-2", "-rotate-5", "rotate-4", "-rotate-1"][i % 9])}>
              <Link href={`/countries/${country.slug}`} className="block rounded-[0.75rem] bg-white p-2 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.6)]">
                <Flag id={country.id} className="h-auto w-full rounded-[0.4rem] ring-black/10" />
                <span className="mt-1.5 flex items-baseline justify-between gap-1 px-0.5 text-[0.75rem] font-bold text-ink">
                  <span className="truncate">{country.name}</span>
                  <span className="font-medium text-ink-soft">{count}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Stage>
    </div>
  );
}

/* ── Neon "explore the archive" panel with floating category cards ── */
export function ExplorePanel({ archive }: { archive: Archive }) {
  const s = archive.stats();
  const cats = archive.categories
    .filter((c) => archive.categoryCount(c.id) > 0)
    .sort((a, b) => archive.categoryCount(b.id) - archive.categoryCount(a.id))
    .slice(0, 4);
  const card = (c: Category, cls: string) => {
    const thumbs = archive
      .weaponsInCategory(c.id, false)
      .filter((w) => archive.imageFor(w.id))
      .slice(0, 3);
    return (
      <Link
        key={c.id}
        href={`/category/${c.slug}`}
        className={cn("absolute hidden w-64 rounded-md bg-white p-4 text-ink shadow-[0_30px_60px_-24px_rgb(0_0_0/0.45)] transition-transform duration-500 hover:-translate-y-1.5 md:block", cls)}
      >
        <span className="text-xs font-medium text-ink-soft">Category</span>
        <span className="mt-0.5 block text-xl font-bold leading-tight tracking-[-0.03em]">{c.name}</span>
        <span className="mt-3 block text-xs font-medium text-ink-soft">Records in the index</span>
        <span className="mt-1.5 flex gap-1.5">
          {thumbs.map((w) => (
            <span key={w.id} className="relative block h-12 w-16 overflow-hidden rounded-[0.5rem] bg-[#ececec]">
              <WeaponImage image={img(archive, w)} icon={c.icon} surface="well" sizes="64px" className="absolute inset-0" />
            </span>
          ))}
        </span>
        <span className="mt-3 block text-xs font-semibold">{archive.categoryCount(c.id)} records</span>
      </Link>
    );
  };
  return (
    <section className="stage stage-volt surface-light mx-[var(--gutter)] min-h-[520px] sm:min-h-[600px]" aria-labelledby="explore-panel-title">
      {cats[0] && card(cats[0], "-left-6 top-14 -rotate-[14deg]")}
      {cats[1] && card(cats[1], "left-[14%] -bottom-10 rotate-[8deg]")}
      {cats[2] && card(cats[2], "right-[12%] top-10 rotate-[10deg]")}
      {cats[3] && card(cats[3], "-right-8 -bottom-6 -rotate-[9deg]")}
      <div className="relative flex min-h-[520px] flex-col items-center justify-center px-6 text-center sm:min-h-[600px]">
        <h2 id="explore-panel-title" className="display-md text-ink">
          explore the archive
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          our <span className="font-bold text-ink">searchable</span> index of {s.weapons} records
        </p>
        <Link href="/explore" className="pill mt-5 h-11 border-[1.5px] border-ink px-5 text-sm text-ink hover:bg-ink hover:text-white">
          explore <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
