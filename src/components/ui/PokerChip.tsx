/** Pure SVG casino chip. */
export default function PokerChip({
  size = 40,
  color = "#d4af37",
  label,
  className = "",
}: {
  size?: number;
  color?: string;
  label?: string;
  className?: string;
}) {
  const spots = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id={`chip-shine-${color.slice(1)}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="48" fill={color} />
      <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="2" />
      {spots.map((deg) => (
        <rect
          key={deg}
          x="44"
          y="2"
          width="12"
          height="16"
          rx="2"
          fill="#fdfaf0"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="31" fill="rgba(0,0,0,0.18)" />
      <circle cx="50" cy="50" r="29" fill={color} stroke="#fdfaf0" strokeWidth="2.5" strokeDasharray="5 4" />
      {label && (
        <text
          x="50"
          y="57"
          textAnchor="middle"
          fontSize="20"
          fontWeight="900"
          fill="#fdfaf0"
          style={{ fontFamily: "var(--font-geist-sans)" }}
        >
          {label}
        </text>
      )}
      <circle cx="50" cy="50" r="48" fill={`url(#chip-shine-${color.slice(1)})`} />
    </svg>
  );
}
