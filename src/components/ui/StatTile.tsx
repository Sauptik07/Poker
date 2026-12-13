"use client";

import type { ReactNode } from "react";
import AnimatedNumber from "./AnimatedNumber";
import { GlassCard } from "./Motion";

export default function StatTile({
  label,
  value,
  format = "money",
  decimals = 2,
  sub,
  icon,
  tone = "default",
  gold = false,
  suffix,
}: {
  label: string;
  value: number;
  format?: "money" | "signed" | "int" | "pct" | "chips" | "plain";
  decimals?: number;
  sub?: ReactNode;
  icon?: ReactNode;
  tone?: "default" | "win" | "loss" | "gold";
  gold?: boolean;
  suffix?: string;
}) {
  const toneClass =
    tone === "win" ? "text-win" : tone === "loss" ? "text-loss" : tone === "gold" ? "text-gold-gradient" : "text-white";
  return (
    <GlassCard gold={gold} className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="label !mb-0">{label}</p>
        {icon && <span className="text-gold-400/70">{icon}</span>}
      </div>
      <p className={`mt-2 text-2xl font-black tracking-tight sm:text-3xl ${toneClass}`}>
        <AnimatedNumber value={value} format={format} decimals={decimals} />
        {suffix && <span className="ml-0.5 text-lg text-white/50">{suffix}</span>}
      </p>
      {sub && <div className="mt-1 truncate text-xs text-white/45">{sub}</div>}
    </GlassCard>
  );
}
