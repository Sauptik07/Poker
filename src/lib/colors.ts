/** Ten vivid, distinguishable player colours tuned for a dark felt background. */
export const PLAYER_COLORS = [
  "#f5c542", // gold
  "#4ade80", // green
  "#60a5fa", // blue
  "#f472b6", // pink
  "#a78bfa", // violet
  "#fb923c", // orange
  "#2dd4bf", // teal
  "#f87171", // red
  "#facc15", // yellow
  "#38bdf8", // sky
  "#c084fc", // purple
  "#a3e635", // lime
];

export const playerColor = (idx: number) => PLAYER_COLORS[((idx % PLAYER_COLORS.length) + PLAYER_COLORS.length) % PLAYER_COLORS.length];

export const WIN = "#34d399";
export const LOSS = "#fb7185";
export const GOLD = "#e8c065";
