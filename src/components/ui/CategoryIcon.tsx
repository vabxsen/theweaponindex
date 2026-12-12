import { cn } from "@/lib/utils";

/**
 * Stylised category glyphs (generic silhouettes, not depictions of any specific
 * weapon). Drawn as 1.5px line art on a 64×24 grid.
 */
const PATHS: Record<string, string> = {
  handgun: "M14 7h30l2 1.5V12H28l-2 1.5-1.5 7h-6.2l1.8-8.5H14zM44 8.5h4M26 13.5c1.5 2.5 3.5 2.5 5 0",
  smg: "M8 9h36l2 1v3H34l-1 2h-4l-1-2h-6l-1.5 7.5H17L18.5 13H12l-4 4H5l2-6zM46 10.5h8M29 15l-.5 6h4l.5-6",
  "assault-rifle": "M3 10h10l3-1h28l1 1h14v2H45l-1 1H33l-1.5 1.5c1 3 2 5.5 4 7l-3.5 1.5c-2-2-3-4.5-3.5-8H22l-2 6.5h-4L18 13H13l-6 5H3l2-6zM26 9V7h8v2",
  "battle-rifle": "M2 10h12l2-1h30l1 1h15v2H47l-1 1H34v8h-4v-8H22l-2 6h-4l2-6h-4l-7 5H2l2-6zM26 9V7h10v2",
  "sniper-rifle": "M2 11h11l3-1h26l1 1h19v1.5H43l-1 1H30v3h-3v-3H21l-1.5 5h-4l1.5-5h-3l-8 4H2l2-6zM22 10V6h16v4M20 6h20M46 13l-4 9M46 13l4 9",
  shotgun: "M2 11h10l3-1h45v2H35v1.5H15l-7 4H2l2-5zM36 13.5h14v2.5H36z",
  "machine-gun": "M2 10h10l3-1h30l1 1h7v1h9v1.5h-9v1H45l-1 1H31v-2H22l-2 5h-4l2-5h-5l-6 4H2l2-6zM30 13v4h6v-4M48 14l-4 8M48 14l4 8M24 9V6h10v3",
  ballistic: "M4 12h44l8-3.5c3 1 5 2.2 6 3.5-1 1.3-3 2.5-6 3.5L48 12M8 12 4 6h6l5 6M8 12l-4 6h6l5-6M30 9.5v5",
  cruise: "M6 12h44c4 0 7 .8 10 0-3-.8-6-2-10-2H6M6 12l-3-4h5l4 4M6 12l-3 4h5l4-4M26 10l8-6h3l-4 6M26 14l8 6h3l-4-6",
  atgm: "M10 12h34c4 0 8 .8 12 0-4-.8-8-2-12-2H10v4M10 12 6 8h5l3 4M10 12l-4 4h5l3-4M38 10l2-3h3l-1 3M38 14l2 3h3l-1-3",
  sam: "M6 12h46c3 0 6 .6 8 0-2-.6-5-1.5-8-1.5H6M6 12 3 7h5l4 5M6 12l-3 5h5l4-5M44 10.5l2-3h3l-1 3M44 13.5l2 3h3l-1-3M22 9.5v5",
  aam: "M5 12h48c3 0 5 .4 7 0-2-.4-4-1-7-1H5M5 12 2 8h5l3 4M5 12l-3 4h5l3-4M46 11l2-3h2.5l-1 3M46 13l2 3h2.5l-1-3",
  "anti-ship": "M8 12h40c4 0 8 .7 11 0-3-.7-7-1.8-11-1.8H8M8 12l-3-4h5l4 4M8 12l-3 4h5l4-4M24 10l5-5h3l-2 5M24 14l5 5h3l-2-5M2 12h6",
  "air-to-surface": "M6 12h42c4 0 7 .8 10 0-3-.8-6-2-10-2H6M6 12 3 7h5l4 5M6 12l-3 5h5l4-5M28 10l4-4h3l-2 4M28 14l4 4h3l-2-4",
  hypersonic: "M6 14.5 52 11l8 1-8 1.5zM6 14.5l2-5 44 1.5M18 9.8l4-3h6l-2 3.4",
  slbm: "M8 10h40l7-2.5c2.5 1 4 1.8 5 2.5-1 .7-2.5 1.5-5 2.5L48 10M10 10 7 6h5l4 4M2 18c3-1.5 5-1.5 8 0s5 1.5 8 0 5-1.5 8 0 5 1.5 8 0 5-1.5 8 0 5 1.5 8 0 5-1.5 8 0",
};

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const d = PATHS[icon] ?? PATHS.cruise;
  return (
    <svg viewBox="0 0 64 24" className={cn("shrink-0", className)} fill="none" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
