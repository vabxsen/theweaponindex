"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { wikimediaSrcSet } from "@/lib/wikimedia";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { cn } from "@/lib/utils";

interface Props {
  image: { url: string; width: number; height: number; alt: string; backdrop?: "plain" | "scene" } | null;
  icon: string;
  sizes?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  fit?: "contain" | "cover";
  /**
   * "well": the image sits on a light panel. White-backdrop photos are blended
   * in (multiply) so the weapon floats; scene photos fill the panel.
   * "dark": plain contain/cover on a dark surface.
   */
  surface?: "well" | "dark";
}

/**
 * Hotlinked Wikimedia Commons image with a responsive srcset of standard thumbnail
 * widths. Falls back to the category glyph when there is no free image or it fails
 * to load — never to an unrelated picture.
 */
export function WeaponImage({ image, icon, sizes = "(min-width: 1024px) 33vw, 100vw", className, imgClassName, priority, fit, surface = "dark" }: Props) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const well = surface === "well";
  // cn() only joins classes, so leave positioning to the caller when it sets one.
  const positioned = /(^|\s)(absolute|fixed|sticky)(\s|$)/.test(className ?? "");
  const plain = image?.backdrop === "plain";

  // The image is visible straight from the server HTML. An image that already
  // failed before hydration never fires React's onError, so catch that here.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setFailed(true);
  }, [image?.url]);

  if (!image || failed) {
    return (
      <div className={cn("flex items-center justify-center", className)} role="img" aria-label="No free image available">
        <CategoryIcon icon={icon} className={cn("w-3/5 max-w-56", well ? "text-ink/25" : "text-iron")} />
      </div>
    );
  }

  const resolvedFit = fit ?? (well ? (plain ? "contain" : "cover") : "contain");
  const { src, srcSet } = wikimediaSrcSet(image.url, image.width);
  return (
    <div className={cn(!positioned && "relative", "overflow-hidden", className)}>
      <img
        ref={ref}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={cn(
          "h-full w-full",
          resolvedFit === "contain" ? "object-contain" : "object-cover",
          well && plain && "blend-plain p-[8%]",
          imgClassName,
        )}
      />
    </div>
  );
}
