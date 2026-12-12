import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type StageTone = "sky" | "grey" | "blue" | "black" | "volt";

const TONE_CLASS: Record<StageTone, string> = {
  sky: "stage-sky",
  grey: "stage-grey surface-light",
  blue: "stage-blue",
  black: "stage-black",
  volt: "stage-volt surface-light",
};

/** Light tones carry ink-coloured headlines; dark tones carry white. */
export const isLightTone = (tone: StageTone) => tone === "grey" || tone === "volt";

/**
 * A full-width rounded "stage": headline top-left, a short note top-right,
 * one subject in the middle and a pill call-to-action at the bottom centre.
 */
export function Stage({
  tone = "grey",
  eyebrow,
  title,
  titleAs: TitleAs = "h2",
  lead,
  aside,
  cta,
  children,
  className,
  bodyClassName,
  id,
  labelledBy,
}: {
  tone?: StageTone;
  /** Small line above the headline (breadcrumb, kicker) */
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  titleAs?: "h1" | "h2" | "h3";
  /** Secondary lines under the headline (links, variants) */
  lead?: React.ReactNode;
  aside?: React.ReactNode;
  cta?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
  labelledBy?: string;
}) {
  const light = isLightTone(tone);
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn("stage flex flex-col", !/(^|\s)mx-/.test(className ?? "") && "mx-[var(--gutter)]", TONE_CLASS[tone], className)}
    >
      {(title || aside) && (
        <div className="relative z-10 flex flex-col gap-4 p-6 sm:p-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl">
            {eyebrow && <div className={cn("mb-4 text-sm font-semibold", light ? "text-ink-soft" : "text-white/80")}>{eyebrow}</div>}
            {title && (
              <TitleAs id={labelledBy} className={cn("display-xl", light ? "text-ink" : "text-white")}>
                {title}
              </TitleAs>
            )}
            {lead && <div className={cn("mt-3", light ? "text-ink-soft" : "text-white/75")}>{lead}</div>}
          </div>
          {aside && (
            <div className={cn("max-w-[20rem] text-[0.9375rem] font-medium leading-snug md:text-right", light ? "text-ink" : "text-white")}>{aside}</div>
          )}
        </div>
      )}
      <div className={cn("relative flex flex-1 items-center justify-center", bodyClassName)}>{children}</div>
      {cta && <div className="relative z-10 flex justify-center px-4 pb-6 pt-4 sm:pb-8">{cta}</div>}
    </section>
  );
}

/**
 * Compact page-opening stage: breadcrumb, headline, lede and numbers on the left,
 * one record's photo on the right with a solid "View …" button. The records the
 * page is about start right below it.
 */
export function SplitStage({
  tone = "grey",
  eyebrow,
  title,
  lead,
  stats,
  media,
  mediaLink,
  children,
  className,
}: {
  tone?: StageTone;
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  lead?: React.ReactNode;
  stats?: { label: string; value: React.ReactNode }[];
  media?: React.ReactNode;
  mediaLink?: { href: string; label: string };
  /** Extra content under the numbers (pills, links) */
  children?: React.ReactNode;
  className?: string;
}) {
  const light = isLightTone(tone);
  return (
    <section className={cn("stage mx-[var(--gutter)] mt-[var(--gutter)]", TONE_CLASS[tone], className)}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 px-6 py-8 sm:px-10 sm:py-10 lg:min-h-[440px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-10">
        <div className="relative z-10 min-w-0">
          {eyebrow && <div className={cn("mb-4 text-sm font-semibold", light ? "text-ink-soft" : "text-white/80")}>{eyebrow}</div>}
          <h1 className={cn("display-xl", light ? "text-ink" : "text-white")}>{title}</h1>
          {lead && <div className={cn("mt-3 max-w-xl text-base leading-relaxed", light ? "text-ink-soft" : "text-white/85")}>{lead}</div>}
          {stats && stats.length > 0 && (
            <dl className={cn("mt-6 flex flex-wrap gap-x-8 gap-y-3", light ? "text-ink" : "text-white")}>
              {stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className={cn("text-xs font-medium", light ? "text-ink-soft" : "text-white/75")}>{s.label}</dt>
                  <dd className="text-3xl font-bold tracking-[-0.04em] tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {children}
        </div>
        {media && (
          <div className="relative flex min-h-56 items-center sm:min-h-72 lg:min-h-[360px]">
            {media}
            {mediaLink && (
              <Link href={mediaLink.href} className="group pill pill-dark absolute bottom-0 right-0 z-10 h-10 px-4 text-sm font-semibold">
                {mediaLink.label}
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** One solid call-to-action that says what it does: "View AK-47 →", "Browse countries →". */
export function StageCta({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group pill pill-volt h-12 px-6 text-[0.9375rem] font-semibold", className)}>
      {children}
      <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
    </Link>
  );
}

/** Neon pill link. */
export function PillLink({
  href,
  children,
  tone = "volt",
  className,
  ...rest
}: { href: string; children: React.ReactNode; tone?: "volt" | "light" | "dark"; className?: string } & Omit<React.ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={cn("pill h-11 px-5 text-sm", tone === "volt" ? "pill-volt" : tone === "light" ? "pill-light" : "pill-dark", className)} {...rest}>
      {children}
    </Link>
  );
}

/** Round arrow beside card captions: white, turning neon when its card is hovered. */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-white text-black transition-[transform,background-color] duration-300 group-hover:translate-x-0.5 group-hover:bg-signal", className)} aria-hidden>
      <ArrowRight className="size-4" />
    </span>
  );
}
