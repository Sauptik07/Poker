import { fmtMoney } from "@/lib/stats";

export default function Money({
  value,
  sign = true,
  className = "",
}: {
  value: number;
  sign?: boolean;
  className?: string;
}) {
  const tone = !sign ? "" : value > 0.004 ? "text-win" : value < -0.004 ? "text-loss" : "text-white/60";
  return <span className={`num font-semibold ${tone} ${className}`}>{fmtMoney(value, sign)}</span>;
}
