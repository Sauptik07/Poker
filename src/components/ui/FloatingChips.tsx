"use client";

import { motion, useReducedMotion } from "framer-motion";
import PokerChip from "./PokerChip";

const CHIPS = [
  { x: "6%", y: "18%", size: 46, color: "#b91c1c", d: 0, r: -20 },
  { x: "86%", y: "10%", size: 58, color: "#d4af37", d: 0.6, r: 15 },
  { x: "78%", y: "66%", size: 40, color: "#1d4ed8", d: 1.1, r: 30 },
  { x: "14%", y: "72%", size: 34, color: "#111827", d: 1.6, r: -10 },
  { x: "48%", y: "-6%", size: 28, color: "#16a34a", d: 0.3, r: 5 },
  { x: "95%", y: "42%", size: 30, color: "#7c3aed", d: 2, r: -25 },
];

export default function FloatingChips() {
  const reduce = useReducedMotion();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {CHIPS.map((c, i) => (
        <motion.div
          key={i}
          className="absolute drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]"
          style={{ left: c.x, top: c.y }}
          initial={{ opacity: 0, y: -120, rotate: c.r - 90 }}
          animate={
            reduce
              ? { opacity: 0.85, y: 0, rotate: c.r }
              : { opacity: 0.85, y: [0, -14, 0], rotate: [c.r, c.r + 14, c.r] }
          }
          transition={
            reduce
              ? { duration: 0 }
              : {
                  opacity: { duration: 0.6, delay: c.d * 0.4 },
                  y: { duration: 5 + i, repeat: Infinity, ease: "easeInOut", delay: c.d },
                  rotate: { duration: 7 + i, repeat: Infinity, ease: "easeInOut", delay: c.d },
                }
          }
        >
          <PokerChip size={c.size} color={c.color} />
        </motion.div>
      ))}
    </div>
  );
}
