import { cn } from "@/lib/utils";

/**
 * THE WEAPON INDEX mark: three small solid glyphs (index chevron, diamond,
 * slash). Pure SVG, reused by the navbar, footer and favicon.
 */
export function LogoMark({ className }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 52 18" className={cn("shrink-0", className)} aria-hidden="true" fill="currentColor">
      <path d="M0 16 7.5 2 15 16h-4.2L7.5 9.6 4.2 16z" />
      <path d="m26 2 7 7-7 7-7-7z" />
      <path d="M38 16 47 2h5l-9 14z" />
    </svg>
  );
}

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-white", className)}>
      <LogoMark className={compact ? "h-3.5 w-auto" : "h-4 w-auto"} />
      <span className="whitespace-nowrap text-[0.8125rem] font-bold leading-none tracking-[-0.04em] min-[400px]:text-[0.9375rem]">THE WEAPON INDEX</span>
    </span>
  );
}
