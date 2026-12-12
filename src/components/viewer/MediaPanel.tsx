"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Box, ImageOff } from "lucide-react";
import type { ViewerModel } from "./ModelViewer";
import { WeaponImage } from "@/components/weapons/WeaponImage";
import { detectWebGL, useClientValue } from "@/lib/use-client-value";
import { cn } from "@/lib/utils";

const ModelViewer = dynamic(() => import("./ModelViewer"), {
  ssr: false,
  loading: () => <ViewerSkeleton />,
});

function ViewerSkeleton() {
  return (
    <div className="grid h-full place-items-center" role="status">
      <span className="text-sm text-smoke">Loading 3D viewer…</span>
    </div>
  );
}

interface Props {
  name: string;
  icon: string;
  image: { url: string; width: number; height: number; alt: string; backdrop?: "plain" | "scene" } | null;
  model: ViewerModel | null;
  /** On a light stage, let a plain-backdrop photo float with no frame */
  bare?: boolean;
  className?: string;
}

/**
 * Left-column media: the licensed 3D model when one exists, otherwise the sourced
 * photograph with an explicit "3D MODEL UNAVAILABLE" state. Never substitutes a
 * generic or unrelated model.
 */
export function MediaPanel({ name, icon, image, model, bare, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const webgl = useClientValue(detectWebGL, true);

  useEffect(() => {
    const el = ref.current;
    if (!el || !model) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [model]);

  const showModel = model && webgl && !error;
  const plain = image?.backdrop === "plain";
  const float = !showModel && plain && bare;

  return (
    <div
      ref={ref}
      className={cn(
        "relative w-full overflow-hidden rounded-md",
        !className?.includes("aspect-") && "aspect-[4/3]",
        float ? "" : !showModel && plain ? "well" : "bg-[#0e0e0e] ring-1 ring-white/10",
        className,
      )}
    >
      {showModel ? (
        inView ? <ModelViewer model={model} name={name} onError={(e) => setError(e.message || "The model file could not be loaded.")} /> : <ViewerSkeleton />
      ) : (
        <>
          <WeaponImage
            image={image}
            icon={icon}
            priority
            surface={plain ? "well" : "dark"}
            fit="contain"
            sizes="(min-width: 1024px) 1000px, 100vw"
            className={cn("absolute inset-0", plain ? "" : "p-3 sm:p-5")}
          />
          <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex h-9 items-center gap-2 rounded-full bg-black/75 px-4 text-white backdrop-blur-md">
              {error ? <AlertTriangle className="size-3.5 text-amber" aria-hidden /> : <Box className="size-3.5 text-white/70" aria-hidden />}
              <span className="text-xs font-bold uppercase tracking-[0.06em]">{error ? "3D model failed to load" : model && !webgl ? "3D viewer needs WebGL" : "3D model unavailable"}</span>
            </div>
            {!model && (
              <Link href="/about#add-models" className="flex h-9 items-center rounded-full bg-black/75 px-4 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-signal hover:text-black">
                Add a licensed model
              </Link>
            )}
          </div>
          {!image && (
            <div className="absolute left-3 top-3 flex h-8 items-center gap-2 rounded-full bg-black/75 px-3 text-xs text-white/80">
              <ImageOff className="size-3" aria-hidden /> No freely licensed photo
            </div>
          )}
        </>
      )}
    </div>
  );
}
