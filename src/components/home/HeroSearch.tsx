"use client";

import { Search } from "lucide-react";
import { openPalette } from "@/components/layout/CommandPalette";
import { detectMac, useClientValue } from "@/lib/use-client-value";
import { cn } from "@/lib/utils";

/** The home page's search box: a large field that opens the command palette. */
export function HeroSearch({ total, className }: { total: number; className?: string }) {
  const mac = useClientValue(detectMac, false);
  return (
    <button
      type="button"
      onClick={openPalette}
      className={cn(
        "flex h-14 w-full max-w-lg items-center gap-3 rounded-full bg-white pl-5 pr-3 text-left text-base text-ink-soft shadow-[0_18px_40px_-18px_rgb(0_0_0/0.55)] transition-shadow hover:shadow-[0_22px_50px_-16px_rgb(0_0_0/0.6)]",
        className,
      )}
    >
      <Search className="size-5 shrink-0 text-ink" aria-hidden />
      <span className="flex-1 truncate">Search {total} weapons, countries, makers…</span>
      <kbd className="hidden rounded-md bg-black/[0.07] px-2 py-1 font-sans text-xs font-medium text-ink-soft sm:block">{mac ? "⌘K" : "Ctrl K"}</kbd>
    </button>
  );
}
