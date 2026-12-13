"use client";

import confetti from "canvas-confetti";

const COLORS = ["#d4af37", "#f7e7b4", "#34d399", "#ffffff", "#e8c065"];

function reduced() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function burst() {
  if (reduced()) return;
  confetti({ particleCount: 140, spread: 90, startVelocity: 45, origin: { y: 0.65 }, colors: COLORS, scalar: 1.1 });
}

export function celebrate(durationMs = 2200) {
  if (reduced()) return;
  const end = Date.now() + durationMs;
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 }, colors: COLORS });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 }, colors: COLORS });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
  burst();
}
