import { describe, it, expect } from "vitest";
import { buildStats, filterByPeriod, h2hFor, type RawData } from "./stats";

const C = 2250;
const net = (final: number, buy = C, addon = 0) => ((final - buy - addon) * 15) / C;

const e = (session_id: string, player_id: string, final: number, addon = 0) => ({
  session_id,
  player_id,
  buy_in_chips: C,
  addon_chips: addon,
  final_chips: final,
  net_dollars: net(final, C, addon),
});

const data: RawData = {
  players: [
    { id: "a", name: "Alice" },
    { id: "b", name: "Bob" },
    { id: "c", name: "Cara" },
  ],
  sessions: [
    { id: "s2", date: "2026-02-10", note: null },
    { id: "s1", date: "2026-01-05", note: "first" },
    { id: "s3", date: "2026-02-20", note: null },
  ],
  entries: [
    // s1: a +15, b −15 (rebought, busted again), c 0
    e("s1", "a", 4500),
    e("s1", "b", 2250, 2250),
    e("s1", "c", 2250),
    // s2: b rebought and came back to win
    e("s2", "a", 0),
    e("s2", "b", 9000, 2250),
    e("s2", "c", 0),
    // s3: a wins again
    e("s3", "a", 3375),
    e("s3", "b", 1125),
  ],
};

describe("stats", () => {
  const s = buildStats(data);

  it("orders sessions newest first and numbers them chronologically", () => {
    expect(s.sessions.map((x) => x.id)).toEqual(["s3", "s2", "s1"]);
    expect(s.sessions[2].number).toBe(1);
  });

  it("computes per-player totals and streaks", () => {
    const a = s.players.find((p) => p.id === "a")!;
    expect(a.totalNet).toBe(15 - 15 + 7.5);
    expect(a.wins).toBe(2);
    expect(a.losses).toBe(1);
    expect(a.longestWinStreak).toBe(1);
    expect(a.currentStreak).toBe(1);
    expect(a.series.map((p) => p.cum)).toEqual([15, 0, 7.5]);
    expect(a.form).toEqual(["W", "L", "W"]);
  });

  it("analyses rebuys", () => {
    const b = s.players.find((p) => p.id === "b")!;
    expect(b.totalRebuys).toBe(2);
    expect(b.rebuySessions).toBe(2);
    // s1: final 2250 vs addon 2250 → not paid off; s2: 6750 > 2250 → paid off
    expect(b.rebuyPaidOff).toBe(1);
    expect(b.rebuyComebacks).toBe(1);
    expect(b.maxInvested?.chips).toBe(4500);
  });

  it("computes head to head", () => {
    const h = h2hFor(s.h2h, "a", "b")!;
    expect(h.sessions).toBe(3);
    expect(h.xAbove).toBe(2);
    expect(h.yAbove).toBe(1);
    const rev = h2hFor(s.h2h, "b", "a")!;
    expect(rev.xAbove).toBe(1);
    expect(rev.flow).toBe(-h.flow);
  });

  it("builds group, trend and period rows", () => {
    expect(s.group.totalSessions).toBe(3);
    expect(s.trend).toHaveLength(3);
    expect(s.trend[2].a).toBe(7.5);
    expect(s.monthly.map((m) => m.key)).toEqual(["2026-01", "2026-02"]);
    expect(s.yearly).toHaveLength(1);
    const zeroSum = s.sessions.every(
      (x) => Math.abs(x.entries.reduce((t, y) => t + y.net, 0)) < 0.01
    );
    expect(zeroSum).toBe(true);
  });

  it("hands out awards and records", () => {
    expect(s.awards.find((a) => a.key === "rebuy")?.playerId).toBe("b");
    expect(s.records.find((r) => r.key === "bw")?.holder).toBe("Bob");
  });

  it("filters by period", () => {
    const f = filterByPeriod(data, "30d", new Date(2026, 1, 25));
    expect(f.sessions.map((x) => x.id).sort()).toEqual(["s2", "s3"]);
    expect(f.entries.every((x) => x.session_id !== "s1")).toBe(true);
  });
});
