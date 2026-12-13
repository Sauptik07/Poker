/**
 * Settlement engine.
 *
 * Money is handled internally in integer cents to avoid floating point drift.
 *
 * Ledger model:
 *   balance(p) = Σ net_dollars(p over all sessions)
 *              + Σ payments sent by p
 *              − Σ payments received by p
 *   balance > 0  → p is owed money
 *   balance < 0  → p owes money
 */

export interface PlayerNet {
  playerId: string;
  netDollars: number;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number; // dollars
}

export type Transfer = Settlement;

/** playerId → balance in cents */
export type Balances = Map<string, number>;

export interface LedgerEntry {
  player_id: string;
  net_dollars: number | string;
}

export interface LedgerPayment {
  from_player_id: string;
  to_player_id: string;
  amount: number | string;
}

export const toCents = (dollars: number | string) =>
  Math.round(Number(dollars) * 100);
export const toDollars = (cents: number) => Math.round(cents) / 100;

/** Exact DP is used up to this many non-zero balances (2^n states). */
const EXACT_LIMIT = 20;

/* ------------------------------------------------------------------ */
/* Balances                                                            */
/* ------------------------------------------------------------------ */

export function computeBalances(
  entries: LedgerEntry[],
  payments: LedgerPayment[] = []
): Balances {
  const b: Balances = new Map();
  const add = (id: string, cents: number) =>
    b.set(id, (b.get(id) ?? 0) + cents);

  for (const e of entries) add(e.player_id, toCents(e.net_dollars));
  for (const p of payments) {
    const c = toCents(p.amount);
    add(p.from_player_id, c);
    add(p.to_player_id, -c);
  }
  return b;
}

/**
 * Session nets are individually rounded to the cent, so the group total can
 * drift by a cent or two. Absorb any residual into the largest balance on the
 * matching side so the books close exactly at zero.
 */
export function normalizeBalances(balances: Balances): Balances {
  const out: Balances = new Map();
  let total = 0;
  balances.forEach((v, k) => {
    const c = Math.round(v);
    if (c !== 0) out.set(k, c);
    total += c;
  });
  if (total !== 0 && out.size > 0) {
    // total > 0 means creditors are owed more than debtors owe: shave the top creditor.
    let pick: string | null = null;
    let best = 0;
    out.forEach((v, k) => {
      const score = total > 0 ? v : -v;
      if (score > best) {
        best = score;
        pick = k;
      }
    });
    if (pick !== null) {
      const v = out.get(pick)! - total;
      if (v === 0) out.delete(pick);
      else out.set(pick, v);
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Greedy (largest debtor ↔ largest creditor)                           */
/* ------------------------------------------------------------------ */

function greedyCents(
  items: { id: string; cents: number }[]
): Transfer[] {
  const debtors = items
    .filter((i) => i.cents < 0)
    .map((i) => ({ id: i.id, amt: -i.cents }))
    .sort((a, b) => b.amt - a.amt || a.id.localeCompare(b.id));
  const creditors = items
    .filter((i) => i.cents > 0)
    .map((i) => ({ id: i.id, amt: i.cents }))
    .sort((a, b) => b.amt - a.amt || a.id.localeCompare(b.id));

  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const t = Math.min(debtors[i].amt, creditors[j].amt);
    if (t > 0) out.push({ from: debtors[i].id, to: creditors[j].id, amount: toDollars(t) });
    debtors[i].amt -= t;
    creditors[j].amt -= t;
    if (debtors[i].amt === 0) i++;
    if (creditors[j].amt === 0) j++;
  }
  return out;
}

export function greedySettlements(balances: Balances): Transfer[] {
  const norm = normalizeBalances(balances);
  return greedyCents(Array.from(norm, ([id, cents]) => ({ id, cents })));
}

/* ------------------------------------------------------------------ */
/* Optimal: minimum number of transfers                                */
/* ------------------------------------------------------------------ */

/**
 * The minimum number of transfers to settle n non-zero balances is n − K,
 * where K is the maximum number of disjoint zero-sum groups the players can
 * be split into. We find K with a DP over subsets, then settle each group
 * independently (each group needs exactly size − 1 transfers).
 */
export function optimizeSettlements(balances: Balances): Transfer[] {
  const norm = normalizeBalances(balances);
  const items = Array.from(norm, ([id, cents]) => ({ id, cents })).sort(
    (a, b) => a.id.localeCompare(b.id)
  );
  const n = items.length;
  if (n === 0) return [];
  if (n > EXACT_LIMIT) return greedyCents(items);

  const full = (1 << n) - 1;
  const size = 1 << n;
  const sum = new Int32Array(size);
  const dp = new Int8Array(size);
  const choice = new Int8Array(size); // which bit was removed last

  for (let mask = 1; mask < size; mask++) {
    const low = mask & -mask;
    const bit = 31 - Math.clz32(low);
    sum[mask] = sum[mask ^ low] + items[bit].cents;

    let best = -1;
    let bestBit = 0;
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) {
        const v = dp[mask ^ (1 << i)];
        if (v > best) {
          best = v;
          bestBit = i;
        }
      }
    }
    dp[mask] = best + (sum[mask] === 0 ? 1 : 0);
    choice[mask] = bestBit;
  }

  // Reconstruct: walking from full → 0, every zero-sum mask closes a group.
  const groups: { id: string; cents: number }[][] = [];
  let current: { id: string; cents: number }[] = [];
  let mask = full;
  while (mask) {
    if (sum[mask] === 0 && current.length > 0) {
      groups.push(current);
      current = [];
    }
    const bit = choice[mask];
    current.push(items[bit]);
    mask ^= 1 << bit;
  }
  if (current.length) groups.push(current);

  const out: Transfer[] = [];
  for (const g of groups) out.push(...greedyCents(g));
  return out.sort((a, b) => b.amount - a.amount);
}

/* ------------------------------------------------------------------ */
/* Banker mode                                                          */
/* ------------------------------------------------------------------ */

/**
 * Every debtor pays one banker; the banker pays every creditor.
 * Default banker is the biggest creditor (so they collect the most and send the least).
 */
export function bankerSettlements(
  balances: Balances,
  bankerId?: string
): { banker: string | null; transfers: Transfer[] } {
  const norm = normalizeBalances(balances);
  if (norm.size === 0) return { banker: bankerId ?? null, transfers: [] };

  let banker = bankerId;
  if (!banker) {
    let best = -Infinity;
    norm.forEach((v, k) => {
      if (v > best) {
        best = v;
        banker = k;
      }
    });
  }

  const inbound: Transfer[] = [];
  const outbound: Transfer[] = [];
  norm.forEach((v, k) => {
    if (k === banker) return;
    if (v < 0) inbound.push({ from: k, to: banker!, amount: toDollars(-v) });
    else if (v > 0) outbound.push({ from: banker!, to: k, amount: toDollars(v) });
  });
  inbound.sort((a, b) => b.amount - a.amount);
  outbound.sort((a, b) => b.amount - a.amount);
  return { banker: banker ?? null, transfers: [...inbound, ...outbound] };
}

/* ------------------------------------------------------------------ */
/* Per-session / legacy helpers                                         */
/* ------------------------------------------------------------------ */

/**
 * Per-session settlement (used for "who would have paid whom that night").
 */
export function calculateSettlements(players: PlayerNet[]): Settlement[] {
  const b: Balances = new Map();
  for (const p of players) b.set(p.playerId, (b.get(p.playerId) ?? 0) + toCents(p.netDollars));
  return greedySettlements(b);
}

/**
 * How many transfers the old approach (settle every session separately, then
 * net each pair across sessions) would need for the current outstanding debt.
 */
export function pairwiseTransferCount(
  sessions: PlayerNet[][],
  payments: LedgerPayment[] = []
): number {
  const pair = new Map<string, number>(); // "lo|hi" → cents, positive = lo owes hi
  const add = (from: string, to: string, cents: number) => {
    const lo = from < to ? from : to;
    const hi = from < to ? to : from;
    const key = `${lo}|${hi}`;
    pair.set(key, (pair.get(key) ?? 0) + (from === lo ? cents : -cents));
  };
  for (const s of sessions) {
    for (const t of calculateSettlements(s)) add(t.from, t.to, toCents(t.amount));
  }
  for (const p of payments) add(p.to_player_id, p.from_player_id, toCents(p.amount));
  let count = 0;
  pair.forEach((v) => {
    if (Math.abs(v) > 1) count++;
  });
  return count;
}

/** Apply transfers to balances (test / preview helper). */
export function applyTransfers(balances: Balances, transfers: Transfer[]): Balances {
  const out: Balances = new Map(balances);
  for (const t of transfers) {
    const c = toCents(t.amount);
    out.set(t.from, (out.get(t.from) ?? 0) + c);
    out.set(t.to, (out.get(t.to) ?? 0) - c);
  }
  return out;
}
