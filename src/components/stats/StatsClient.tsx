"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Stats } from "@/lib/stats";
import PageHeader from "@/components/ui/PageHeader";
import Segmented from "@/components/ui/Segmented";
import EmptyState from "@/components/ui/EmptyState";
import TrendsTab from "./TrendsTab";
import HeadToHeadTab from "./HeadToHeadTab";
import ChipsTab from "./ChipsTab";
import RecordsTab from "./RecordsTab";

type Tab = "trends" | "h2h" | "chips" | "records";
const TABS: { value: Tab; label: string }[] = [
  { value: "trends", label: "📈 Trends" },
  { value: "h2h", label: "⚔️ Head-to-Head" },
  { value: "chips", label: "🪙 Chips & Rebuys" },
  { value: "records", label: "🏆 Records" },
];

export default function StatsClient({
  stats,
  initialTab,
  initialA,
  initialB,
}: {
  stats: Stats;
  initialTab?: string;
  initialA?: string;
  initialB?: string;
}) {
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.value === initialTab) ? (initialTab as Tab) : "trends");

  if (stats.group.totalSessions === 0) {
    return (
      <div>
        <PageHeader eyebrow="Deep Stats" title="Stats" />
        <EmptyState title="Nothing to crunch yet" body="Play a session and the numbers will start flowing." />
      </div>
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Deep Stats" title="The Numbers" subtitle="Trends, rivalries, and receipts." />
      <div className="sticky top-14 z-30 -mx-4 mb-6 bg-gradient-to-b from-[#04100b] via-[#04100bee] to-transparent px-4 pb-3 pt-1 sm:mx-0 sm:px-0 md:top-16">
        <Segmented
          id="stats-tab"
          value={tab}
          onChange={(t) => {
            setTab(t);
            const url = new URL(window.location.href);
            url.searchParams.set("tab", t);
            window.history.replaceState(null, "", url);
          }}
          options={TABS}
        />
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3 }}
        >
          {tab === "trends" && <TrendsTab stats={stats} />}
          {tab === "h2h" && <HeadToHeadTab stats={stats} initialA={initialA} initialB={initialB} />}
          {tab === "chips" && <ChipsTab stats={stats} />}
          {tab === "records" && <RecordsTab stats={stats} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
