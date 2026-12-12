"use client";

import { useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { CompareToggle } from "./CompareToggle";

/** Bottom-centre pill that follows the reader down a record page once the header has scrolled away. */
export function StickyCompareBar({ slug, name }: { slug: string; name: string }) {
  const { scrollY } = useScroll();
  const [show, setShow] = useState(false);

  useMotionValueEvent(scrollY, "change", (v) => {
    const nearEnd = v + window.innerHeight > document.documentElement.scrollHeight - 520;
    setShow(v > 820 && !nearEnd);
  });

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
          <div className="pill pill-dark h-12 max-w-full gap-3 pl-5 pr-1.5 text-[0.9375rem] shadow-[0_20px_50px_-15px_rgb(0_0_0/0.9)]">
            <span className="truncate font-semibold">{name}</span>
            <CompareToggle slug={slug} name={name} size="sm" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
