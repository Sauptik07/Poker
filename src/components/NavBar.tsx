"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { BarChart3, Home, Plus, Trophy, Users, Wallet, History } from "lucide-react";
import PokerChip from "@/components/ui/PokerChip";

const desktopLinks = [
  { href: "/", label: "Home", icon: Home },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/stats", label: "Stats", icon: BarChart3 },
  { href: "/history", label: "History", icon: History },
  { href: "/players", label: "Players", icon: Users },
  { href: "/settle", label: "Settle Up", icon: Wallet },
];

const mobileLeft = [
  { href: "/", label: "Home", icon: Home },
  { href: "/stats", label: "Stats", icon: BarChart3 },
];
const mobileRight = [
  { href: "/settle", label: "Settle", icon: Wallet },
  { href: "/leaderboard", label: "Ranks", icon: Trophy },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function NavBar() {
  const pathname = usePathname();

  return (
    <>
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink-950/70 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 md:h-16">
          <Link href="/" className="group flex items-center gap-2.5">
            <motion.div whileHover={{ rotate: 180 }} transition={{ type: "spring", stiffness: 200, damping: 12 }}>
              <PokerChip size={30} color="#d4af37" />
            </motion.div>
            <span className="text-lg font-black tracking-tight">
              <span className="text-gold-gradient">POKER</span>
              <span className="text-white/90"> NIGHT</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {desktopLinks.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                    active ? "text-ink-950" : "text-white/60 hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-gradient-to-b from-gold-300 to-gold-500 shadow-glow"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    <l.icon size={15} strokeWidth={2.4} />
                    {l.label}
                  </span>
                </Link>
              );
            })}
            <Link href="/sessions/new" className="btn-gold ml-2 !px-4 !py-2 text-sm">
              <Plus size={16} strokeWidth={3} /> New Session
            </Link>
          </nav>

          <Link
            href="/players"
            className={`rounded-full p-2 md:hidden ${isActive(pathname, "/players") ? "text-gold-400" : "text-white/60"}`}
            aria-label="Players"
          >
            <Users size={20} />
          </Link>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.07] bg-ink-950/85 backdrop-blur-2xl md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-2 pt-1.5">
          {mobileLeft.map((l) => (
            <TabLink key={l.href} {...l} active={isActive(pathname, l.href)} />
          ))}
          <div className="flex justify-center">
            <Link href="/sessions/new" aria-label="New session" className="-mt-7">
              <motion.div
                whileTap={{ scale: 0.88, rotate: 90 }}
                className="flex h-16 w-16 animate-glow-pulse items-center justify-center rounded-full border-4 border-ink-950 bg-gradient-to-b from-gold-300 via-gold-500 to-gold-600 text-ink-950"
              >
                <Plus size={28} strokeWidth={3} />
              </motion.div>
            </Link>
          </div>
          {mobileRight.map((l) => (
            <TabLink key={l.href} {...l} active={isActive(pathname, l.href)} />
          ))}
        </div>
      </nav>
    </>
  );
}

function TabLink({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: typeof Home;
  active: boolean;
}) {
  return (
    <Link href={href} className="relative flex flex-col items-center gap-0.5 py-1.5">
      {active && (
        <motion.span
          layoutId="tab-dot"
          className="absolute -top-1.5 h-1 w-8 rounded-full bg-gold-400 shadow-glow"
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        />
      )}
      <motion.span whileTap={{ scale: 0.85 }} className={active ? "text-gold-400" : "text-white/45"}>
        <Icon size={22} strokeWidth={active ? 2.5 : 2} />
      </motion.span>
      <span className={`text-[10px] font-semibold ${active ? "text-gold-300" : "text-white/40"}`}>{label}</span>
    </Link>
  );
}
