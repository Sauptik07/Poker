"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { Award } from "@/lib/stats";

export default function AwardCard({ award, index = 0, className = "" }: { award: Award; index?: number; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.92 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ delay: index * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className={`snap-start ${className}`}
    >
      <Link
        href={`/players/${award.playerId}`}
        className="glass-gold group flex h-full w-full flex-col gap-1 p-4"
      >
        <motion.span
          className="text-3xl"
          whileHover={{ rotate: [0, -15, 15, -8, 0], scale: 1.2 }}
          transition={{ duration: 0.6 }}
        >
          {award.emoji}
        </motion.span>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.16em] text-gold-300">{award.title}</p>
        <p className="text-lg font-black leading-tight">{award.name}</p>
        <p className="num text-sm font-semibold text-white/80">{award.value}</p>
        <p className="mt-auto pt-1 text-[11px] leading-snug text-white/40">{award.desc}</p>
      </Link>
    </motion.div>
  );
}
