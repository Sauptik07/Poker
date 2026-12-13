"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import Avatar from "./Avatar";
import AnimatedNumber from "./AnimatedNumber";

export interface PodiumEntry {
  id: string;
  name: string;
  color: number;
  value: number;
  sub?: string;
}

const ORDER = [1, 0, 2]; // silver, gold, bronze visually
const HEIGHTS = ["h-28 sm:h-36", "h-20 sm:h-24", "h-14 sm:h-16"];
const MEDALS = [
  "from-gold-200 via-gold-400 to-gold-600",
  "from-slate-100 via-slate-300 to-slate-500",
  "from-amber-500 via-amber-700 to-amber-900",
];

export default function Podium({ entries, linkPlayers = true }: { entries: PodiumEntry[]; linkPlayers?: boolean }) {
  const top = entries.slice(0, 3);
  return (
    <div className="flex items-end justify-center gap-2 sm:gap-4">
      {ORDER.filter((i) => top[i]).map((rank) => {
        const p = top[rank];
        const inner = (
          <div className="flex flex-col items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.3, y: 30 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 220, damping: 14, delay: 0.5 + (2 - rank) * 0.2 }}
              className="relative mb-2"
            >
              {rank === 0 && (
                <motion.div
                  initial={{ y: -20, opacity: 0, rotate: -30 }}
                  whileInView={{ y: 0, opacity: 1, rotate: -12 }}
                  viewport={{ once: true }}
                  transition={{ delay: 1.3, type: "spring", stiffness: 300, damping: 10 }}
                  className="absolute -top-5 left-1/2 -translate-x-1/2 text-gold-400 drop-shadow-[0_0_10px_rgba(232,192,101,0.8)]"
                >
                  <Crown size={24} fill="currentColor" />
                </motion.div>
              )}
              <Avatar name={p.name} color={p.color} size={rank === 0 ? 64 : 52} />
            </motion.div>
            <p className="max-w-[96px] truncate text-sm font-bold sm:max-w-[130px]">{p.name}</p>
            <p className={`text-sm font-black ${p.value >= 0 ? "text-win" : "text-loss"}`}>
              <AnimatedNumber value={p.value} format="signed" />
            </p>
            {p.sub && <p className="text-[10px] text-white/40">{p.sub}</p>}
            <motion.div
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.1 + (2 - rank) * 0.15 }}
              style={{ originY: 1 }}
              className={`mt-2 flex w-20 items-start justify-center rounded-t-xl bg-gradient-to-b ${MEDALS[rank]} pt-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.5),0_20px_40px_-10px_rgba(0,0,0,0.8)] sm:w-28 ${HEIGHTS[rank]}`}
            >
              <span className="text-2xl font-black text-ink-950/70 sm:text-3xl">{rank + 1}</span>
            </motion.div>
          </div>
        );
        return linkPlayers ? (
          <Link key={p.id} href={`/players/${p.id}`} className="transition-transform hover:-translate-y-1">
            {inner}
          </Link>
        ) : (
          <div key={p.id}>{inner}</div>
        );
      })}
    </div>
  );
}
