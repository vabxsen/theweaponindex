import { cn } from "@/lib/utils";

/**
 * Giant scrolling type band. Decorative: it is hidden from assistive tech, so
 * the page must carry its own heading. Stops for reduced motion (globals.css).
 */
export function Marquee({
  children,
  className,
  speed = 32,
  reverse = false,
}: {
  children: React.ReactNode;
  className?: string;
  /** Seconds for one loop */
  speed?: number;
  reverse?: boolean;
}) {
  const run = (
    <span className="flex shrink-0 items-center">
      {Array.from({ length: 4 }, (_, i) => (
        <span key={i} className="pr-[0.28em]">
          {children}
        </span>
      ))}
    </span>
  );
  return (
    <div className={cn("overflow-hidden select-none", className)} aria-hidden>
      <div
        className="marquee-track flex w-max marquee-type"
        style={{ animation: `marquee ${speed}s linear infinite`, animationDirection: reverse ? "reverse" : undefined }}
      >
        {run}
        {run}
      </div>
    </div>
  );
}
