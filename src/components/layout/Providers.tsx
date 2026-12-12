"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import Lenis from "lenis";
import { EASE } from "@/lib/motion";

const HEADER_OFFSET = -104;

/** Scroll to the element named in location.hash, if any. Returns whether it did. */
function scrollToHash(lenis: Lenis | null) {
  const id = decodeURIComponent(window.location.hash.slice(1));
  const el = id ? document.getElementById(id) : null;
  if (!el) return false;
  if (lenis) lenis.scrollTo(el, { offset: HEADER_OFFSET, immediate: true, force: true });
  else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET });
  return true;
}

/** Smooth scrolling (disabled for reduced motion) and global motion settings. */
function useSmoothScroll() {
  const lenisRef = useRef<Lenis | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => 1 - Math.pow(1 - t, 4),
      prevent: (node) => !!(node as HTMLElement).closest?.("[role=dialog],[data-lenis-prevent]"),
      anchors: { offset: HEADER_OFFSET },
    });
    lenisRef.current = lenis;
    let frame = 0;
    const raf = (time: number) => {
      // Pause while a modal (Radix scroll lock) is open.
      if (document.body.hasAttribute("data-scroll-locked")) lenis.stop();
      else lenis.start();
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // On route change: honour a #hash target once the new page has laid out, else start at the top.
  // After a client-side route change, move keyboard/screen-reader focus to the new
  // page's content (WCAG focus-on-route-change). Skipped on the first load.
  const firstRoute = useRef(true);
  useEffect(() => {
    const isFirst = firstRoute.current;
    firstRoute.current = false;
    const t = window.setTimeout(() => {
      if (!scrollToHash(lenisRef.current)) lenisRef.current?.scrollTo(0, { immediate: true, force: true });
      if (!isFirst) document.getElementById("main")?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(t);
  }, [pathname]);
}

export function Providers({ children }: { children: React.ReactNode }) {
  useSmoothScroll();
  return (
    <MotionConfig reducedMotion="user" transition={{ ease: EASE, duration: 0.6 }}>
      {children}
    </MotionConfig>
  );
}
