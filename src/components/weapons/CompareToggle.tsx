"use client";

import Link from "next/link";
import { ArrowRight, Check, Layers, Plus } from "lucide-react";
import { COMPARE_MAX, useCompare } from "@/lib/compare-store";
import { cn } from "@/lib/utils";

export function CompareToggle({ slug, name, size = "md" }: { slug: string; name: string; size?: "md" | "sm" }) {
  const h = size === "sm" ? "h-9 px-4" : "h-11 px-5";
  const compare = useCompare();
  const selected = compare.has(slug);
  const disabled = !selected && compare.full;
  const others = compare.items.filter((s) => s !== slug);
  const href = `/compare?w=${(selected ? compare.items : [...compare.items, slug]).join(",")}`;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => compare.toggle(slug)}
        disabled={disabled}
        aria-pressed={selected}
        className={cn(
          "pill text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          h,
          selected ? "bg-white text-black hover:bg-white/85" : "pill-volt",
        )}
        title={disabled ? `Compare holds up to ${COMPARE_MAX} records` : undefined}
      >
        {selected ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
        {selected ? "In compare" : "Add to compare"}
        <span className="sr-only"> {name}</span>
      </button>
      {(selected ? others.length >= 1 : compare.items.length >= 1) && (
        <Link href={href} className={cn("pill pill-glass text-sm hover:bg-white/30", h)}>
          <Layers className="size-3.5" aria-hidden />
          Compare {selected ? compare.items.length : compare.items.length + 1}
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
