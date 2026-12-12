"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { CompareToggle } from "./CompareToggle";

/**
 * Bottom-centre "Add to compare" bar for long record pages. It appears only when
 * none of the page's own compare buttons (marked data-compare-anchor) is on screen,
 * so there is never more than one visible.
 */
export function StickyCompareBar({ slug, name }: { slug: string; name: string }) {
  const { scrollY } = useScroll();
  const [pastTop, setPastTop] = useState(false);
  const [anchorVisible, setAnchorVisible] = useState(true);

  useMotionValueEvent(scrollY, "change", (v) => {
    const nearEnd = v + window.innerHeight > document.documentElement.scrollHeight - 520;
    setPastTop(v > 400 && !nearEnd);
  });

  useEffect(() => {
    const anchors = Array.from(document.querySelectorAll("[data-compare-anchor]"));
    if (!anchors.length) return;
    const visible = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setAnchorVisible(visible.size > 0);
    });
    anchors.forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, []);

  const show = pastTop && !anchorVisible;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4"
        >
          <div className="pill pill-dark h-14 max-w-full gap-3 pl-5 pr-2 text-[0.9375rem] shadow-[0_20px_50px_-15px_rgb(0_0_0/0.9)]">
            <span className="truncate font-semibold">{name}</span>
            <CompareToggle slug={slug} name={name} size="sm" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
