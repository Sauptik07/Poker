"use client";

import { animate, useInView, useMotionValue, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

type Format = "money" | "signed" | "int" | "pct" | "chips" | "plain";

export function formatValue(v: number, format: Format, decimals = 2) {
  switch (format) {
    case "money":
      return `$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    case "signed": {
      const s = v > 0.004 ? "+" : v < -0.004 ? "-" : "";
      return `${s}$${Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    }
    case "pct":
      return `${v > 0 ? "+" : ""}${v.toFixed(decimals)}%`;
    case "chips":
    case "int":
      return Math.round(v).toLocaleString("en-US");
    default:
      return v.toFixed(decimals);
  }
}

/** Spring count-up that starts when scrolled into view. */
export default function AnimatedNumber({
  value,
  format = "plain",
  decimals = 2,
  duration = 1.4,
  className = "",
}: {
  value: number;
  format?: Format;
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState(() => formatValue(reduce ? value : 0, format, decimals));

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setDisplay(formatValue(value, format, decimals));
      return;
    }
    const controls = animate(mv, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(formatValue(v, format, decimals)),
    });
    return () => controls.stop();
  }, [inView, value, format, decimals, duration, mv, reduce]);

  return (
    <span ref={ref} className={`num ${className}`}>
      {display}
    </span>
  );
}
