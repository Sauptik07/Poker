"use client";

import { motion } from "framer-motion";
import type { Stats } from "@/lib/stats";
import AwardCard from "@/components/ui/AwardCard";

export default function RecordsTab({ stats }: { stats: Stats }) {
  return (
    <div className="space-y-8">
      <section>
        <p className="section-title mb-3">Record book</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {stats.records.map((r, i) => (
            <motion.div
              key={r.key}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05, type: "spring", stiffness: 200, damping: 20 }}
              whileHover={{ y: -3 }}
              className={`relative overflow-hidden p-5 ${r.tone === "gold" ? "glass-gold" : "glass"}`}
            >
              <div
                className={`absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl ${
                  r.tone === "win" ? "bg-win-500/25" : r.tone === "loss" ? "bg-loss-500/25" : "bg-gold-500/25"
                }`}
              />
              <p className="label">{r.label}</p>
              <p className={`num text-3xl font-black ${r.tone === "win" ? "text-win" : r.tone === "loss" ? "text-loss" : "text-gold-gradient"}`}>{r.value}</p>
              <p className="mt-1 font-bold">{r.holder}</p>
              {r.sub && <p className="text-xs text-white/40">{r.sub}</p>}
            </motion.div>
          ))}
        </div>
      </section>
      <section>
        <p className="section-title mb-3">Awards</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {stats.awards.map((a, i) => (
            <AwardCard key={a.key} award={a} index={i} />
          ))}
        </div>
      </section>
    </div>
  );
}
