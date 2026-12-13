"use client";

import { motion } from "framer-motion";

export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  id,
  size = "md",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  id: string;
  size?: "sm" | "md";
}) {
  return (
    <div className="scrollbar-none inline-flex max-w-full overflow-x-auto rounded-full border border-white/10 bg-black/30 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            onClick={() => onChange(o.value)}
            className={`relative shrink-0 whitespace-nowrap rounded-full font-semibold transition-colors ${
              size === "sm" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-sm"
            } ${active ? "text-ink-950" : "text-white/55 hover:text-white"}`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-full bg-gradient-to-b from-gold-300 to-gold-500"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative z-10">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
