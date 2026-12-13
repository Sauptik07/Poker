"use client";

import { AnimatePresence, motion } from "framer-motion";
import { playerColor } from "@/lib/colors";
import type { Transfer } from "@/lib/settlements";

export interface FlowNode {
  id: string;
  name: string;
  color: number;
  balance: number; // dollars
}

const W = 440;
const H = 440;
const CX = W / 2;
const CY = H / 2;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

/**
 * Animated money-flow graph. Players sit on a ring (the banker, if any, sits
 * in the middle). Each transfer is a curved arrow with marching dashes.
 */
export default function FlowGraph({
  nodes,
  transfers,
  centerId,
}: {
  nodes: FlowNode[];
  transfers: Transfer[];
  centerId?: string | null;
}) {
  const ring = nodes.filter((n) => n.id !== centerId);
  const R = ring.length <= 2 ? 120 : 160;
  const pos = new Map<string, { x: number; y: number }>();
  ring.forEach((n, i) => {
    const a = -Math.PI / 2 + (i / ring.length) * Math.PI * 2 + (ring.length === 2 ? Math.PI / 2 : 0);
    pos.set(n.id, { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) });
  });
  if (centerId) pos.set(centerId, { x: CX, y: CY });

  const maxAmt = Math.max(1, ...transfers.map((t) => t.amount));
  const NODE_R = 26;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-[520px] overflow-visible">
      <defs>
        <radialGradient id="flow-felt" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#167044" stopOpacity="0.35" />
          <stop offset="70%" stopColor="#0a3d27" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#e8c065" />
        </marker>
        <filter id="flow-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* felt table */}
      <ellipse cx={CX} cy={CY} rx={R + 50} ry={R + 50} fill="url(#flow-felt)" />
      <motion.ellipse
        cx={CX}
        cy={CY}
        rx={R + 50}
        ry={R + 50}
        fill="none"
        stroke="rgba(232,192,101,0.18)"
        strokeWidth="1.5"
        strokeDasharray="3 7"
        animate={{ rotate: 360 }}
        transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
      />

      {/* edges */}
      <AnimatePresence>
        {transfers.map((t, i) => {
          const a = pos.get(t.from);
          const b = pos.get(t.to);
          if (!a || !b) return null;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          // shorten so arrows stop at node edge
          const sx = a.x + ux * (NODE_R + 4);
          const sy = a.y + uy * (NODE_R + 4);
          const ex = b.x - ux * (NODE_R + 8);
          const ey = b.y - uy * (NODE_R + 8);
          // bend towards the outside a touch
          const bend = Math.min(40, len * 0.15);
          const mx = (sx + ex) / 2 - uy * bend;
          const my = (sy + ey) / 2 + ux * bend;
          const d = `M${sx},${sy} Q${mx},${my} ${ex},${ey}`;
          const lx = 0.25 * sx + 0.5 * mx + 0.25 * ex;
          const ly = 0.25 * sy + 0.5 * my + 0.25 * ey;
          const w = 1.5 + (t.amount / maxAmt) * 3.5;
          const label = `$${t.amount.toFixed(t.amount % 1 ? 2 : 0)}`;
          const key = `${t.from}-${t.to}`;
          return (
            <motion.g key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
              <motion.path
                d={d}
                fill="none"
                stroke="rgba(232,192,101,0.22)"
                strokeWidth={w + 4}
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.9, delay: 0.2 + i * 0.12, ease: "easeInOut" }}
              />
              <motion.path
                d={d}
                fill="none"
                stroke="#e8c065"
                strokeWidth={w}
                strokeLinecap="round"
                strokeDasharray="6 6"
                markerEnd="url(#flow-arrow)"
                filter="url(#flow-glow)"
                className="animate-dash"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.9 + i * 0.12 }}
              />
              {/* travelling coin */}
              <motion.circle
                r="4"
                fill="#fff6d8"
                filter="url(#flow-glow)"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0, 1, 1, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, delay: 1 + i * 0.3, repeatDelay: 0.6 }}
              >
                <animateMotion dur="1.8s" repeatCount="indefinite" path={d} begin={`${1 + i * 0.3}s`} />
              </motion.circle>
              <motion.g
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 1 + i * 0.12, type: "spring", stiffness: 300, damping: 18 }}
              >
                <rect x={lx - label.length * 4 - 8} y={ly - 11} width={label.length * 8 + 16} height="22" rx="11" fill="#05080a" stroke="rgba(232,192,101,0.55)" />
                <text x={lx} y={ly + 4} textAnchor="middle" fontSize="12" fontWeight="800" fill="#f7e7b4" style={{ fontFamily: "var(--font-geist-mono)" }}>
                  {label}
                </text>
              </motion.g>
            </motion.g>
          );
        })}
      </AnimatePresence>

      {/* nodes */}
      {nodes.map((n, i) => {
        const p = pos.get(n.id);
        if (!p) return null;
        const c = playerColor(n.color);
        const settled = Math.abs(n.balance) < 0.005;
        const tone = settled ? "rgba(255,255,255,0.45)" : n.balance > 0 ? "#34d399" : "#fb7185";
        const isCenter = n.id === centerId;
        return (
          <motion.g
            key={n.id}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1, x: p.x, y: p.y }}
            transition={{ type: "spring", stiffness: 180, damping: 16, delay: i * 0.05 }}
          >
            {!settled && (
              <motion.circle
                r={NODE_R + 6}
                fill="none"
                stroke={tone}
                strokeWidth="2"
                animate={{ opacity: [0.6, 0, 0.6], scale: [1, 1.25, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.2 }}
              />
            )}
            <circle r={isCenter ? NODE_R + 6 : NODE_R} fill="#0b1512" stroke={isCenter ? "#e8c065" : c} strokeWidth={isCenter ? 3 : 2.5} />
            <circle r={isCenter ? NODE_R + 6 : NODE_R} fill={c} fillOpacity="0.16" />
            <text y="5" textAnchor="middle" fontSize="15" fontWeight="900" fill={c}>
              {initials(n.name)}
            </text>
            <text y={NODE_R + (isCenter ? 24 : 18)} textAnchor="middle" fontSize="12" fontWeight="700" fill="rgba(255,255,255,0.88)" stroke="#06100c" strokeWidth="4" paintOrder="stroke">
              {n.name.length > 12 ? n.name.slice(0, 11) + "…" : n.name}
            </text>
            <text y={NODE_R + (isCenter ? 38 : 32)} textAnchor="middle" fontSize="11" fontWeight="700" fill={tone} stroke="#06100c" strokeWidth="4" paintOrder="stroke" style={{ fontFamily: "var(--font-geist-mono)" }}>
              {settled ? "even" : `${n.balance > 0 ? "+" : "-"}$${Math.abs(n.balance).toFixed(2)}`}
            </text>
            {isCenter && (
              <text y={-NODE_R - 14} textAnchor="middle" fontSize="10" fontWeight="800" letterSpacing="2" fill="#e8c065">
                BANKER
              </text>
            )}
          </motion.g>
        );
      })}
    </svg>
  );
}
