import { describe, it, expect } from "vitest";
import {
  applyTransfers,
  bankerSettlements,
  calculateSettlements,
  computeBalances,
  greedySettlements,
  normalizeBalances,
  optimizeSettlements,
  pairwiseTransferCount,
  toCents,
  type Balances,
} from "./settlements";

const bal = (obj: Record<string, number>): Balances =>
  new Map(Object.entries(obj).map(([k, v]) => [k, toCents(v)]));

function allZero(b: Balances) {
  return Array.from(b.values()).every((v) => v === 0);
}

describe("settlement: computeBalances", () => {
  it("sums nets and applies payments", () => {
    const b = computeBalances(
      [
        { player_id: "a", net_dollars: -20 },
        { player_id: "b", net_dollars: 20 },
        { player_id: "a", net_dollars: 5 },
        { player_id: "b", net_dollars: "-5" },
      ],
      [{ from_player_id: "a", to_player_id: "b", amount: 10 }]
    );
    expect(b.get("a")).toBe(-500);
    expect(b.get("b")).toBe(500);
  });

  it("fully paid ledger is all zero", () => {
    const b = computeBalances(
      [
        { player_id: "a", net_dollars: -12.34 },
        { player_id: "b", net_dollars: 12.34 },
      ],
      [{ from_player_id: "a", to_player_id: "b", amount: 12.34 }]
    );
    expect(allZero(b)).toBe(true);
  });
});

describe("settlement: normalizeBalances", () => {
  it("absorbs rounding residue so the books close at zero", () => {
    const n = normalizeBalances(new Map([["a", -333], ["b", -333], ["c", 667]]));
    const total = Array.from(n.values()).reduce((s, v) => s + v, 0);
    expect(total).toBe(0);
    expect(n.get("c")).toBe(666);
  });
});

describe("settlement: optimizeSettlements", () => {
  it("returns nothing when everyone is even", () => {
    expect(optimizeSettlements(bal({ a: 0, b: 0 }))).toEqual([]);
  });

  it("settles every balance to zero", () => {
    const b = bal({ a: -30, b: -15, c: 10, d: 25, e: 10 });
    const t = optimizeSettlements(b);
    expect(allZero(applyTransfers(normalizeBalances(b), t))).toBe(true);
  });

  it("finds zero-sum sub-groups that greedy misses", () => {
    // Pairs (a,d) (b,e) (c,f) cancel exactly → optimal is 3 transfers.
    const b = bal({ a: -10, b: -7, c: -3, d: 10, e: 7, f: 3 });
    const opt = optimizeSettlements(b);
    expect(opt.length).toBe(3);
    expect(allZero(applyTransfers(b, opt))).toBe(true);

    const tricky = bal({ a: -6, b: -5, c: -4, d: 9, e: 6 });
    // {a,e} sums to 0 and {b,c,d} sums to 0 → 1 + 2 = 3 transfers
    expect(optimizeSettlements(tricky).length).toBe(3);
    expect(greedySettlements(tricky).length).toBeGreaterThanOrEqual(3);
  });

  it("is never worse than greedy (randomized)", () => {
    let seed = 42;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let trial = 0; trial < 200; trial++) {
      const n = 2 + Math.floor(rnd() * 9);
      const vals: number[] = [];
      for (let i = 0; i < n - 1; i++) vals.push(Math.round((rnd() * 80 - 40) * 100));
      vals.push(-vals.reduce((s, v) => s + v, 0));
      const b: Balances = new Map(vals.map((v, i) => [`p${i}`, v]));
      const opt = optimizeSettlements(b);
      const greedy = greedySettlements(b);
      expect(opt.length).toBeLessThanOrEqual(greedy.length);
      expect(allZero(applyTransfers(normalizeBalances(b), opt))).toBe(true);
      const nonZero = vals.filter((v) => v !== 0).length;
      expect(opt.length).toBeLessThanOrEqual(Math.max(0, nonZero - 1));
    }
  });

  it("collapses the one-person-pays-five scenario across sessions", () => {
    // Over 3 nights, per-session settling produces a web of payments.
    const sessions = [
      [
        { playerId: "a", netDollars: -50 },
        { playerId: "b", netDollars: 10 },
        { playerId: "c", netDollars: 10 },
        { playerId: "d", netDollars: 10 },
        { playerId: "e", netDollars: 10 },
        { playerId: "f", netDollars: 10 },
      ],
      [
        { playerId: "b", netDollars: -10 },
        { playerId: "c", netDollars: -10 },
        { playerId: "g", netDollars: 20 },
      ],
      [
        { playerId: "d", netDollars: -10 },
        { playerId: "e", netDollars: -10 },
        { playerId: "f", netDollars: -10 },
        { playerId: "h", netDollars: 30 },
      ],
    ];
    const entries = sessions.flat().map((p) => ({ player_id: p.playerId, net_dollars: p.netDollars }));
    const b = computeBalances(entries);
    const opt = optimizeSettlements(b);
    // Net: a −50, g +20, h +30 → just 2 payments
    expect(opt.length).toBe(2);
    expect(opt.every((t) => t.from === "a")).toBe(true);
    expect(pairwiseTransferCount(sessions)).toBeGreaterThan(opt.length);
  });
});

describe("settlement: bankerSettlements", () => {
  it("routes everything through the biggest winner", () => {
    const b = bal({ a: -30, b: -15, c: 10, d: 25, e: 10 });
    const { banker, transfers } = bankerSettlements(b);
    expect(banker).toBe("d");
    expect(transfers.every((t) => t.from === "d" || t.to === "d")).toBe(true);
    expect(allZero(applyTransfers(b, transfers))).toBe(true);
    expect(transfers.length).toBe(4);
  });

  it("respects a chosen banker", () => {
    const b = bal({ a: -30, b: 30 });
    const { transfers } = bankerSettlements(b, "a");
    expect(transfers).toEqual([{ from: "a", to: "b", amount: 30 }]);
  });
});

describe("settlement: calculateSettlements (per session)", () => {
  it("keeps cent precision", () => {
    const t = calculateSettlements([
      { playerId: "a", netDollars: -10.01 },
      { playerId: "b", netDollars: 3.33 },
      { playerId: "c", netDollars: 6.68 },
    ]);
    const total = t.reduce((s, x) => s + toCents(x.amount), 0);
    expect(total).toBe(1001);
  });
});
