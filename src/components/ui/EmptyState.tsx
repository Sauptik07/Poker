import Link from "next/link";
import PokerChip from "./PokerChip";

export default function EmptyState({
  title,
  body,
  cta = { href: "/sessions/new", label: "Start a session" },
}: {
  title: string;
  body?: string;
  cta?: { href: string; label: string } | null;
}) {
  return (
    <div className="glass flex flex-col items-center gap-4 px-6 py-14 text-center">
      <div className="animate-float">
        <PokerChip size={64} color="#167044" />
      </div>
      <h3 className="text-xl font-bold">{title}</h3>
      {body && <p className="max-w-sm text-sm text-white/50">{body}</p>}
      {cta && (
        <Link href={cta.href} className="btn-gold mt-2">
          {cta.label}
        </Link>
      )}
    </div>
  );
}
