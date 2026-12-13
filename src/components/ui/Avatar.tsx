import { playerColor } from "@/lib/colors";

export default function Avatar({
  name,
  color = 0,
  size = 40,
  ring = true,
  className = "",
}: {
  name: string;
  color?: number;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const c = playerColor(color);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div
      className={`relative flex shrink-0 select-none items-center justify-center rounded-full font-black ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        color: c,
        background: `radial-gradient(circle at 30% 25%, ${c}55, ${c}14 60%, #0000 100%), #0b1512`,
        boxShadow: ring ? `0 0 0 2px ${c}aa, 0 0 18px -2px ${c}66` : undefined,
      }}
    >
      {initials || "?"}
    </div>
  );
}
