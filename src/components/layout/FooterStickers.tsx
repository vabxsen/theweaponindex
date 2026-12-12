"use client";

import { motion } from "motion/react";
import { LogoMark } from "@/components/brand/Logo";

/** Decorative sticker pile that drops onto the footer floor when it scrolls into view. */
const STICKERS: { key: string; x: string; rot: number; delay: number; node: React.ReactNode }[] = [
  {
    key: "facts",
    x: "6%",
    rot: -14,
    delay: 0.05,
    node: <span className="block rounded-full border-2 border-white bg-black px-5 py-2 text-sm font-bold text-white">ALL FACTS</span>,
  },
  {
    key: "plus",
    x: "19%",
    rot: 0,
    delay: 0.18,
    node: (
      <svg viewBox="0 0 40 40" className="size-14 text-white" fill="currentColor" aria-hidden>
        <path d="M15 0h10v15h15v10H25v15H15V25H0V15h15z" />
      </svg>
    ),
  },
  {
    key: "fiction",
    x: "29%",
    rot: 9,
    delay: 0.1,
    node: <span className="block rounded-full border-2 border-white px-5 py-2 text-sm font-bold text-white line-through decoration-2">NO FICTION</span>,
  },
  { key: "diamond", x: "44%", rot: 45, delay: 0.26, node: <span className="block size-11 bg-white" /> },
  {
    key: "year",
    x: "52%",
    rot: -4,
    delay: 0.14,
    node: <span className="block rounded-full bg-volt px-5 py-2 text-sm font-bold text-white">© {new Date().getFullYear()}</span>,
  },
  { key: "quarter", x: "66%", rot: -20, delay: 0.3, node: <span className="block size-16 rounded-tl-full bg-white" /> },
  {
    key: "mark",
    x: "78%",
    rot: 12,
    delay: 0.22,
    node: (
      <span className="grid size-16 place-items-center rounded-full bg-signal text-black">
        <LogoMark className="h-4 w-auto" />
      </span>
    ),
  },
  {
    key: "sourced",
    x: "86%",
    rot: -8,
    delay: 0.08,
    node: <span className="block rounded-full bg-white px-5 py-2 text-sm font-bold text-black">SOURCED</span>,
  },
];

export function FooterStickers() {
  return (
    <motion.div className="relative mx-auto h-40 max-w-[1100px] overflow-hidden sm:h-48" aria-hidden initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.4 }}>
      {STICKERS.map((s) => (
        <motion.div
          key={s.key}
          className="absolute bottom-0"
          style={{ left: s.x }}
          variants={{
            hidden: { y: -260, rotate: s.rot - 30, opacity: 0 },
            show: { y: 0, rotate: s.rot, opacity: 1, transition: { type: "spring", stiffness: 140, damping: 14, mass: 0.9, delay: s.delay } },
          }}
        >
          {s.node}
        </motion.div>
      ))}
    </motion.div>
  );
}
