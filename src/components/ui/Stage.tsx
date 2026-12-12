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

/** "Label [more →]" pill: a glass capsule naming the subject with a neon action inside. */
export function StageCta({ label, href, action = "more", className }: { label: React.ReactNode; href: string; action?: string; className?: string }) {
  return (
    <div className={cn("pill pill-dark h-12 gap-3 pl-5 pr-1.5 text-[0.9375rem]", className)}>
      <span className="font-semibold">{label}</span>
      <Link href={href} className="pill pill-volt h-9 px-4 text-sm hover:translate-x-0.5">
        {action} <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  );
}

/** Neon pill link. */
export function PillLink({
  href,
  children,
  tone = "volt",
  className,
  ...rest
}: { href: string; children: React.ReactNode; tone?: "volt" | "glass" | "dark"; className?: string } & Omit<React.ComponentProps<typeof Link>, "href" | "className">) {
  return (
    <Link href={href} className={cn("pill h-11 px-5 text-sm", tone === "volt" ? "pill-volt" : tone === "glass" ? "pill-glass" : "pill-dark", className)} {...rest}>
      {children}
    </Link>
  );
}

/** Round neon arrow used beside card captions. */
export function ArrowDot({ className }: { className?: string }) {
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full bg-signal text-black transition-transform duration-300 group-hover:translate-x-0.5", className)} aria-hidden>
      <ArrowRight className="size-4" />
    </span>
  );
}
