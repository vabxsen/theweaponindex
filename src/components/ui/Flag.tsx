/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/utils";

/** 3:2 SVG flag from country-flag-icons (MIT), copied to /public/flags at install time. */
export function Flag({ id, name, className }: { id: string; name?: string; className?: string }) {
  return (
    <img
      src={`/flags/${id}.svg`}
      alt={name ? `Flag of ${name}` : ""}
      width={18}
      height={12}
      loading="lazy"
      decoding="async"
      className={cn("inline-block h-3 w-[18px] shrink-0 rounded-[2px] object-cover ring-1 ring-white/15", className)}
    />
  );
}
