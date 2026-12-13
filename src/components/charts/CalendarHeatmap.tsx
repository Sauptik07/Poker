"use client";

import { motion } from "framer-motion";
import { fmtMoney, longDate } from "@/lib/stats";

/** GitHub-style calendar of game nights over the last N weeks. */
export default function CalendarHeatmap({
  data,
  weeks = 26,
  endDate,
}: {
  data: { date: string; count: number; pot: number }[];
  weeks?: number;
  endDate?: string;
}) {
  const map = new Map(data.map((d) => [d.date, d]));
  const maxPot = Math.max(1, ...data.map((d) => d.pot));
  const end = endDate ? new Date(endDate + "T00:00:00Z") : new Date();
  const endUTC = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate()));
  const start = new Date(endUTC.getTime() - (weeks * 7 - 1) * 86400000);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay()); // align to Sunday

  const cols: { date: string; inRange: boolean }[][] = [];
  const cur = new Date(start);
  while (cur <= endUTC || cur.getUTCDay() !== 0) {
    const col: { date: string; inRange: boolean }[] = [];
    for (let d = 0; d < 7; d++) {
      col.push({ date: cur.toISOString().slice(0, 10), inRange: cur <= endUTC });
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    cols.push(col);
    if (cols.length > weeks + 2) break;
  }

  return (
    <div className="scrollbar-none overflow-x-auto">
      <div className="flex min-w-max gap-[3px]">
        {cols.map((col, ci) => (
          <div key={ci} className="flex flex-col gap-[3px]">
            {col.map((c, ri) => {
              const d = map.get(c.date);
              const intensity = d ? 0.35 + 0.65 * (d.pot / maxPot) : 0;
              return (
                <motion.div
                  key={c.date}
                  initial={{ opacity: 0, scale: 0.4 }}
                  whileInView={{ opacity: c.inRange ? 1 : 0.15, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: (ci * 7 + ri) * 0.003, duration: 0.25 }}
                  title={d ? `${longDate(c.date)} · ${fmtMoney(d.pot, false)} pot` : longDate(c.date)}
                  className="h-3 w-3 rounded-[3px] sm:h-3.5 sm:w-3.5"
                  style={{
                    background: d ? `rgba(232,192,101,${intensity})` : "rgba(255,255,255,0.05)",
                    boxShadow: d ? `0 0 8px rgba(232,192,101,${intensity * 0.6})` : undefined,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
