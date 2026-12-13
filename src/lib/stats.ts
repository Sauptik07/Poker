/**
 * Pure stats engine. Takes raw rows from Supabase and produces every
 * derived number the UI needs. Safe to run on the server or the client.
 */
import { BUY_IN_CHIPS, CHIP_TO_DOLLAR } from "./constants";
import { calculateSettlements, type Transfer } from "./settlements";

export interface RawPlayer {
  id: string;
  name: string;
  created_at?: string | null;
}
export interface RawSession {
  id: string;
  date: string; // YYYY-MM-DD
  note: string | null;
  created_at?: string | null;
}
export interface RawEntry {
  session_id: string;
  player_id: string;
  buy_in_chips: number;
  addon_chips: number;
  final_chips: number;
  net_dollars: number;
}
export interface RawData {
  players: RawPlayer[];
  sessions: RawSession[];
  entries: RawEntry[];
}

export interface SessionEntrySummary {
  playerId: string;
  name: string;
  buyIn: number;
  addon: number;
  final: number;
  net: number;
  rebuys: number;
  rank: number;
}

export interface SessionSummary {
  id: string;
  date: string;
  note: string | null;
  number: number; // 1-based chronological
  players: number;
  potChips: number;
  potDollars: number;
  rebuys: number;
  moneyMoved: number;
  entries: SessionEntrySummary[];
  winner: { playerId: string; name: string; net: number } | null;
  loser: { playerId: string; name: string; net: number } | null;
  transfers: Transfer[];
}

export interface SeriesPoint {
  sessionId: string;
  date: string;
  net: number;
  cum: number;
}

export interface PeriodNet {
  key: string;
  label: string;
  net: number;
  sessions: number;
}

export interface PlayerStats {
  id: string;
  name: string;
  color: number;
  sessions: number;
  wins: number;
  losses: number;
  pushes: number;
  winRate: number; // 0..1
  totalNet: number;
  avgNet: number;
  stdDev: number;
  roi: number; // net / invested dollars
  totalInvested: number; // dollars
  best: { net: number; sessionId: string; date: string } | null;
  worst: { net: number; sessionId: string; date: string } | null;
  longestWinStreak: number;
  longestLossStreak: number;
  currentStreak: number; // +n wins, -n losses
  avgFinalChips: number;
  avgInvestedChips: number;
  maxFinalChips: number;
  maxInvested: { chips: number; sessionId: string; date: string } | null;
  totalRebuys: number;
  rebuySessions: number;
  rebuyPaidOff: number; // rebought and final chips > add-on chips (rebuy recovered value)
  rebuyComebacks: number; // rebought and still finished up
  avgNetWithRebuy: number | null;
  avgNetWithoutRebuy: number | null;
  series: SeriesPoint[];
  form: ("W" | "L" | "P")[]; // last 5, most recent last
  byMonth: PeriodNet[];
  byYear: PeriodNet[];
  byWeekday: { day: string; net: number; sessions: number }[];
}

export interface HeadToHead {
  a: string;
  b: string;
  sessions: number;
  aAbove: number;
  bAbove: number;
  ties: number;
  aNet: number; // a's total net in shared sessions
  bNet: number;
  flow: number; // dollars that moved a → b on per-session settling (negative = b → a)
  sessionIds: string[];
}

export interface Award {
  key: string;
  emoji: string;
  title: string;
  desc: string;
  playerId: string;
  name: string;
  value: string;
}

export interface RecordItem {
  key: string;
  label: string;
  value: string;
  holder: string;
  sub?: string;
  tone: "win" | "loss" | "gold";
}

export interface GroupStats {
  totalSessions: number;
  activePlayers: number;
  totalMoneyMoved: number;
  totalChipsPlayed: number;
  totalDollarsPlayed: number;
  avgPot: number;
  totalRebuys: number;
  avgPlayers: number;
  firstDate: string | null;
  lastDate: string | null;
}

export type TrendRow = { sessionId: string; date: string; label: string } & Record<
  string,
  number | string | undefined
>;

export type PeriodRow = { key: string; label: string; sessions: number; moneyMoved: number } & Record<
  string,
  number | string
>;

export interface Stats {
  players: PlayerStats[];
  sessions: SessionSummary[]; // newest first
  h2h: HeadToHead[];
  awards: Award[];
  records: RecordItem[];
  group: GroupStats;
  trend: TrendRow[];
  monthly: PeriodRow[];
  yearly: PeriodRow[];
  heatmap: { date: string; count: number; pot: number }[];
}

/* ------------------------------------------------------------------ */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const r2 = (n: number) => Math.round(n * 100) / 100;

export function monthLabel(key: string) {
  const [y, m] = key.split("-");
  return `${MONTHS[Number(m) - 1]} '${y.slice(2)}`;
}

export function shortDate(date: string) {
  const [, m, d] = date.split("-");
  return `${MONTHS[Number(m) - 1]} ${Number(d)}`;
}

export function longDate(date: string) {
  const d = new Date(date + "T00:00:00Z");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function weekday(date: string) {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export const fmtMoney = (n: number, sign = true) => {
  const abs = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (!sign) return `${n < 0 ? "-" : ""}$${abs}`;
  return `${n > 0 ? "+" : n < 0 ? "-" : ""}$${abs}`;
};

export const fmtChips = (n: number) => Math.round(n).toLocaleString("en-US");

function sortSessions(sessions: RawSession[]) {
  return [...sessions].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.created_at ?? "").localeCompare(b.created_at ?? "") ||
      a.id.localeCompare(b.id)
  );
}

/** Restrict raw data to a period. */
export type Period = "all" | "year" | "90d" | "30d";

export function filterByPeriod(data: RawData, period: Period, today = new Date()): RawData {
  if (period === "all") return data;
  const t = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  let from: string;
  if (period === "year") from = `${t.getUTCFullYear()}-01-01`;
  else {
    const days = period === "90d" ? 90 : 30;
    from = new Date(t.getTime() - days * 86400000).toISOString().slice(0, 10);
  }
  const sessions = data.sessions.filter((s) => s.date >= from);
  const ids = new Set(sessions.map((s) => s.id));
  return {
    players: data.players,
    sessions,
    entries: data.entries.filter((e) => ids.has(e.session_id)),
  };
}

/* ------------------------------------------------------------------ */

export function buildStats(data: RawData): Stats {
  const nameOf = new Map<string, string>();
  for (const p of data.players) nameOf.set(p.id, p.name);

  // Stable colour per player: alphabetical among all players.
  const colorOf = new Map<string, number>();
  [...data.players]
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach((p, i) => colorOf.set(p.id, i));

  const sessions = sortSessions(data.sessions);
  const sessionById = new Map(sessions.map((s) => [s.id, s]));

  const entriesBySession = new Map<string, RawEntry[]>();
  for (const e of data.entries) {
    if (!sessionById.has(e.session_id)) continue;
    const list = entriesBySession.get(e.session_id) ?? [];
    list.push({ ...e, net_dollars: Number(e.net_dollars) });
    entriesBySession.set(e.session_id, list);
  }

  /* ---------------- sessions ---------------- */
  const summaries: SessionSummary[] = [];
  sessions.forEach((s, idx) => {
    const es = entriesBySession.get(s.id) ?? [];
    const sorted = [...es].sort((a, b) => b.net_dollars - a.net_dollars);
    const potChips = es.reduce((sum, e) => sum + e.buy_in_chips + e.addon_chips, 0);
    const entries: SessionEntrySummary[] = sorted.map((e, i) => ({
      playerId: e.player_id,
      name: nameOf.get(e.player_id) ?? "Unknown",
      buyIn: e.buy_in_chips,
      addon: e.addon_chips,
      final: e.final_chips,
      net: r2(e.net_dollars),
      rebuys: r2(e.addon_chips / BUY_IN_CHIPS),
      rank: i + 1,
    }));
    const transfers = calculateSettlements(
      es.map((e) => ({ playerId: e.player_id, netDollars: e.net_dollars }))
    );
    summaries.push({
      id: s.id,
      date: s.date,
      note: s.note,
      number: idx + 1,
      players: es.length,
      potChips,
      potDollars: r2(potChips * CHIP_TO_DOLLAR),
      rebuys: r2(es.reduce((sum, e) => sum + e.addon_chips, 0) / BUY_IN_CHIPS),
      moneyMoved: r2(es.reduce((sum, e) => sum + Math.max(0, e.net_dollars), 0)),
      entries,
      winner: entries.length && entries[0].net > 0
        ? { playerId: entries[0].playerId, name: entries[0].name, net: entries[0].net }
        : null,
      loser: entries.length && entries[entries.length - 1].net < 0
        ? {
            playerId: entries[entries.length - 1].playerId,
            name: entries[entries.length - 1].name,
            net: entries[entries.length - 1].net,
          }
        : null,
      transfers,
    });
  });

  /* ---------------- players ---------------- */
  interface Acc {
    rows: { s: RawSession; e: RawEntry }[];
  }
  const acc = new Map<string, Acc>();
  for (const s of sessions) {
    for (const e of entriesBySession.get(s.id) ?? []) {
      const a = acc.get(e.player_id) ?? { rows: [] };
      a.rows.push({ s, e });
      acc.set(e.player_id, a);
    }
  }

  const players: PlayerStats[] = [];
  for (const [pid, { rows }] of acc) {
    const nets = rows.map((r) => r.e.net_dollars);
    const n = rows.length;
    const totalNet = nets.reduce((s, v) => s + v, 0);
    const avg = totalNet / n;
    const variance = nets.reduce((s, v) => s + (v - avg) ** 2, 0) / n;
    const investedChips = rows.reduce((s, r) => s + r.e.buy_in_chips + r.e.addon_chips, 0);
    const totalInvested = investedChips * CHIP_TO_DOLLAR;

    let best: PlayerStats["best"] = null;
    let worst: PlayerStats["worst"] = null;
    let maxInvested: PlayerStats["maxInvested"] = null;
    let wins = 0, losses = 0, pushes = 0;
    let streak = 0, longestW = 0, longestL = 0;
    let rebuySessions = 0, rebuyPaidOff = 0, rebuyComebacks = 0, totalAddon = 0;
    let withRebuyNet = 0, withoutRebuyNet = 0, withoutCount = 0;
    let cum = 0;
    let maxFinal = 0;
    const series: SeriesPoint[] = [];
    const form: ("W" | "L" | "P")[] = [];
    const month = new Map<string, { net: number; sessions: number }>();
    const year = new Map<string, { net: number; sessions: number }>();
    const wd = WEEKDAYS.map((day) => ({ day, net: 0, sessions: 0 }));

    for (const { s, e } of rows) {
      const net = e.net_dollars;
      cum += net;
      series.push({ sessionId: s.id, date: s.date, net: r2(net), cum: r2(cum) });

      if (!best || net > best.net) best = { net: r2(net), sessionId: s.id, date: s.date };
      if (!worst || net < worst.net) worst = { net: r2(net), sessionId: s.id, date: s.date };
      const inv = e.buy_in_chips + e.addon_chips;
      if (!maxInvested || inv > maxInvested.chips) maxInvested = { chips: inv, sessionId: s.id, date: s.date };
      maxFinal = Math.max(maxFinal, e.final_chips);

      if (net > 0) {
        wins++;
        streak = streak > 0 ? streak + 1 : 1;
        form.push("W");
      } else if (net < 0) {
        losses++;
        streak = streak < 0 ? streak - 1 : -1;
        form.push("L");
      } else {
        pushes++;
        streak = 0;
        form.push("P");
      }
      longestW = Math.max(longestW, streak);
      longestL = Math.max(longestL, -streak);

      if (e.addon_chips > 0) {
        rebuySessions++;
        totalAddon += e.addon_chips;
        withRebuyNet += net;
        if (e.final_chips > e.addon_chips) rebuyPaidOff++;
        if (net > 0) rebuyComebacks++;
      } else {
        withoutRebuyNet += net;
        withoutCount++;
      }

      const mk = s.date.slice(0, 7);
      const yk = s.date.slice(0, 4);
      const m = month.get(mk) ?? { net: 0, sessions: 0 };
      m.net += net;
      m.sessions++;
      month.set(mk, m);
      const y = year.get(yk) ?? { net: 0, sessions: 0 };
      y.net += net;
      y.sessions++;
      year.set(yk, y);
      const w = wd[weekday(s.date)];
      w.net += net;
      w.sessions++;
    }

    players.push({
      id: pid,
      name: nameOf.get(pid) ?? "Unknown",
      color: colorOf.get(pid) ?? 0,
      sessions: n,
      wins,
      losses,
      pushes,
      winRate: n ? wins / n : 0,
      totalNet: r2(totalNet),
      avgNet: r2(avg),
      stdDev: r2(Math.sqrt(variance)),
      roi: totalInvested ? totalNet / totalInvested : 0,
      totalInvested: r2(totalInvested),
      best,
      worst,
      longestWinStreak: longestW,
      longestLossStreak: longestL,
      currentStreak: streak,
      avgFinalChips: Math.round(rows.reduce((s, r) => s + r.e.final_chips, 0) / n),
      avgInvestedChips: Math.round(investedChips / n),
      maxFinalChips: maxFinal,
      maxInvested,
      totalRebuys: r2(totalAddon / BUY_IN_CHIPS),
      rebuySessions,
      rebuyPaidOff,
      rebuyComebacks,
      avgNetWithRebuy: rebuySessions ? r2(withRebuyNet / rebuySessions) : null,
      avgNetWithoutRebuy: withoutCount ? r2(withoutRebuyNet / withoutCount) : null,
      series,
      form: form.slice(-5),
      byMonth: Array.from(month, ([key, v]) => ({ key, label: monthLabel(key), net: r2(v.net), sessions: v.sessions })),
      byYear: Array.from(year, ([key, v]) => ({ key, label: key, net: r2(v.net), sessions: v.sessions })),
      byWeekday: wd.map((w) => ({ ...w, net: r2(w.net) })),
    });
  }
  players.sort((a, b) => b.totalNet - a.totalNet || a.name.localeCompare(b.name));

  /* ---------------- head to head ---------------- */
  const h2hMap = new Map<string, HeadToHead>();
  for (const sum of summaries) {
    const es = sum.entries;
    const flowMap = new Map<string, number>();
    for (const t of sum.transfers) flowMap.set(`${t.from}|${t.to}`, t.amount);
    for (let i = 0; i < es.length; i++) {
      for (let j = i + 1; j < es.length; j++) {
        const [x, y] = es[i].playerId < es[j].playerId ? [es[i], es[j]] : [es[j], es[i]];
        const key = `${x.playerId}|${y.playerId}`;
        const h = h2hMap.get(key) ?? {
          a: x.playerId,
          b: y.playerId,
          sessions: 0,
          aAbove: 0,
          bAbove: 0,
          ties: 0,
          aNet: 0,
          bNet: 0,
          flow: 0,
          sessionIds: [],
        };
        h.sessions++;
        if (x.net > y.net) h.aAbove++;
        else if (y.net > x.net) h.bAbove++;
        else h.ties++;
        h.aNet = r2(h.aNet + x.net);
        h.bNet = r2(h.bNet + y.net);
        h.flow = r2(
          h.flow +
            (flowMap.get(`${x.playerId}|${y.playerId}`) ?? 0) -
            (flowMap.get(`${y.playerId}|${x.playerId}`) ?? 0)
        );
        h.sessionIds.push(sum.id);
        h2hMap.set(key, h);
      }
    }
  }
  const h2h = Array.from(h2hMap.values()).sort((a, b) => b.sessions - a.sessions);

  /* ---------------- group ---------------- */
  const totalChips = summaries.reduce((s, x) => s + x.potChips, 0);
  const group: GroupStats = {
    totalSessions: summaries.length,
    activePlayers: players.length,
    totalMoneyMoved: r2(summaries.reduce((s, x) => s + x.moneyMoved, 0)),
    totalChipsPlayed: totalChips,
    totalDollarsPlayed: r2(totalChips * CHIP_TO_DOLLAR),
    avgPot: summaries.length ? r2((totalChips * CHIP_TO_DOLLAR) / summaries.length) : 0,
    totalRebuys: r2(summaries.reduce((s, x) => s + x.rebuys, 0)),
    avgPlayers: summaries.length
      ? r2(summaries.reduce((s, x) => s + x.players, 0) / summaries.length)
      : 0,
    firstDate: summaries[0]?.date ?? null,
    lastDate: summaries[summaries.length - 1]?.date ?? null,
  };

  /* ---------------- trend ---------------- */
  const running = new Map<string, number>();
  const trend: TrendRow[] = summaries.map((sum) => {
    for (const e of sum.entries) running.set(e.playerId, r2((running.get(e.playerId) ?? 0) + e.net));
    const row: TrendRow = { sessionId: sum.id, date: sum.date, label: shortDate(sum.date) };
    running.forEach((v, k) => (row[k] = v));
    return row;
  });

  /* ---------------- monthly / yearly ---------------- */
  function periodRows(keyOf: (d: string) => string, labelOf: (k: string) => string): PeriodRow[] {
    const map = new Map<string, PeriodRow>();
    for (const sum of summaries) {
      const k = keyOf(sum.date);
      const row =
        map.get(k) ?? ({ key: k, label: labelOf(k), sessions: 0, moneyMoved: 0 } as PeriodRow);
      row.sessions = (row.sessions as number) + 1;
      row.moneyMoved = r2((row.moneyMoved as number) + sum.moneyMoved);
      for (const e of sum.entries) row[e.playerId] = r2(((row[e.playerId] as number) ?? 0) + e.net);
      map.set(k, row);
    }
    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }
  const monthly = periodRows((d) => d.slice(0, 7), monthLabel);
  const yearly = periodRows((d) => d.slice(0, 4), (k) => k);

  /* ---------------- heatmap ---------------- */
  const heat = new Map<string, { count: number; pot: number }>();
  for (const sum of summaries) {
    const h = heat.get(sum.date) ?? { count: 0, pot: 0 };
    h.count++;
    h.pot = r2(h.pot + sum.potDollars);
    heat.set(sum.date, h);
  }
  const heatmap = Array.from(heat, ([date, v]) => ({ date, ...v }));

  /* ---------------- awards & records ---------------- */
  const awards = buildAwards(players);
  const records = buildRecords(players, summaries);

  return {
    players,
    sessions: [...summaries].reverse(),
    h2h,
    awards,
    records,
    group,
    trend,
    monthly,
    yearly,
    heatmap,
  };
}

/* ------------------------------------------------------------------ */

function pick<T>(list: T[], score: (x: T) => number, filter: (x: T) => boolean = () => true) {
  let best: T | null = null;
  let bestScore = -Infinity;
  for (const x of list) {
    if (!filter(x)) continue;
    const s = score(x);
    if (s > bestScore) {
      bestScore = s;
      best = x;
    }
  }
  return best;
}

const pct = (n: number) => `${n >= 0 ? "+" : ""}${Math.round(n * 100)}%`;

function buildAwards(players: PlayerStats[]): Award[] {
  if (players.length === 0) return [];
  const maxSessions = Math.max(...players.map((p) => p.sessions));
  const minS = Math.min(3, maxSessions);
  const out: Award[] = [];
  const add = (p: PlayerStats | null, a: Omit<Award, "playerId" | "name">) => {
    if (p) out.push({ ...a, playerId: p.id, name: p.name });
  };

  const shark = pick(players, (p) => p.roi, (p) => p.sessions >= minS && p.roi > 0);
  add(shark, { key: "shark", emoji: "🦈", title: "The Shark", desc: "Best return on every dollar bought in", value: shark ? `${pct(shark.roi)} ROI` : "" });

  const atm = pick(players, (p) => -p.totalNet, (p) => p.totalNet < 0);
  add(atm, { key: "atm", emoji: "🏧", title: "The ATM", desc: "Most generous donor to the table", value: atm ? fmtMoney(atm.totalNet) : "" });

  const heater = pick(players, (p) => p.longestWinStreak, (p) => p.longestWinStreak >= 2);
  add(heater, { key: "heater", emoji: "🔥", title: "Heater", desc: "Longest winning streak", value: heater ? `${heater.longestWinStreak} in a row` : "" });

  const coaster = pick(players, (p) => p.stdDev, (p) => p.sessions >= 2);
  add(coaster, { key: "coaster", emoji: "🎢", title: "Rollercoaster", desc: "Wildest swings night to night", value: coaster ? `±$${coaster.stdDev.toFixed(2)}` : "" });

  const rock = pick(players, (p) => -p.stdDev, (p) => p.sessions >= minS && p.sessions >= 2 && p.id !== coaster?.id);
  add(rock, { key: "rock", emoji: "🪨", title: "The Rock", desc: "Steadiest results at the table", value: rock ? `±$${rock.stdDev.toFixed(2)}` : "" });

  const rebuy = pick(players, (p) => p.totalRebuys, (p) => p.totalRebuys > 0);
  add(rebuy, { key: "rebuy", emoji: "🔄", title: "Rebuy King", desc: "Never met a rebuy they didn't like", value: rebuy ? `${rebuy.totalRebuys} rebuys` : "" });

  const comeback = pick(players, (p) => p.rebuyComebacks * 1000 + p.rebuyPaidOff, (p) => p.rebuyPaidOff > 0);
  add(comeback, { key: "comeback", emoji: "🧗", title: "Comeback Kid", desc: "Rebuys that actually paid off", value: comeback ? `${comeback.rebuyPaidOff}/${comeback.rebuySessions} paid off` : "" });

  const ironman = pick(players, (p) => p.sessions * 1000 - p.name.length);
  add(ironman, { key: "ironman", emoji: "🗓️", title: "Iron Man", desc: "Never misses a game night", value: ironman ? `${ironman.sessions} sessions` : "" });

  const stack = pick(players, (p) => p.maxFinalChips);
  add(stack, { key: "stack", emoji: "🏔️", title: "Mount Stack", desc: "Biggest chip stack ever built", value: stack ? `${fmtChips(stack.maxFinalChips)} chips` : "" });

  return out;
}

function buildRecords(players: PlayerStats[], sessions: SessionSummary[]): RecordItem[] {
  const out: RecordItem[] = [];
  if (players.length === 0) return out;

  const bw = pick(players, (p) => p.best?.net ?? -Infinity);
  if (bw?.best) out.push({ key: "bw", label: "Biggest Night", value: fmtMoney(bw.best.net), holder: bw.name, sub: longDate(bw.best.date), tone: "win" });

  const bl = pick(players, (p) => -(p.worst?.net ?? Infinity));
  if (bl?.worst) out.push({ key: "bl", label: "Worst Beat", value: fmtMoney(bl.worst.net), holder: bl.name, sub: longDate(bl.worst.date), tone: "loss" });

  const pot = pick(sessions, (s) => s.potDollars);
  if (pot) out.push({ key: "pot", label: "Biggest Pot", value: fmtMoney(pot.potDollars, false), holder: longDate(pot.date), sub: `${pot.players} players · ${fmtChips(pot.potChips)} chips`, tone: "gold" });

  const moved = pick(sessions, (s) => s.moneyMoved);
  if (moved) out.push({ key: "moved", label: "Most Money Moved", value: fmtMoney(moved.moneyMoved, false), holder: longDate(moved.date), sub: moved.winner ? `${moved.winner.name} took ${fmtMoney(moved.winner.net)}` : undefined, tone: "gold" });

  const inv = pick(players, (p) => p.maxInvested?.chips ?? 0);
  if (inv?.maxInvested) out.push({ key: "inv", label: "Biggest Buy-in", value: `${fmtChips(inv.maxInvested.chips)} chips`, holder: inv.name, sub: `${fmtMoney(inv.maxInvested.chips * CHIP_TO_DOLLAR, false)} on ${longDate(inv.maxInvested.date)}`, tone: "loss" });

  const stack = pick(players, (p) => p.maxFinalChips);
  if (stack) out.push({ key: "stack", label: "Tallest Stack", value: `${fmtChips(stack.maxFinalChips)} chips`, holder: stack.name, sub: fmtMoney(stack.maxFinalChips * CHIP_TO_DOLLAR, false) + " worth", tone: "win" });

  const ws = pick(players, (p) => p.longestWinStreak);
  if (ws && ws.longestWinStreak > 0) out.push({ key: "ws", label: "Longest Win Streak", value: `${ws.longestWinStreak} nights`, holder: ws.name, tone: "win" });

  const ls = pick(players, (p) => p.longestLossStreak);
  if (ls && ls.longestLossStreak > 0) out.push({ key: "ls", label: "Longest Cold Streak", value: `${ls.longestLossStreak} nights`, holder: ls.name, tone: "loss" });

  const wr = pick(players, (p) => p.winRate, (p) => p.sessions >= Math.min(3, Math.max(...players.map((x) => x.sessions))));
  if (wr) out.push({ key: "wr", label: "Best Win Rate", value: `${Math.round(wr.winRate * 100)}%`, holder: wr.name, sub: `${wr.wins}W – ${wr.losses}L`, tone: "gold" });

  let rebuyNight: { s: SessionSummary; e: SessionEntrySummary } | null = null;
  for (const s of sessions) for (const e of s.entries) if (e.addon > 0 && (!rebuyNight || e.addon > rebuyNight.e.addon)) rebuyNight = { s, e };
  if (rebuyNight) out.push({ key: "rn", label: "Most Rebuys, One Night", value: `${rebuyNight.e.rebuys}×`, holder: rebuyNight.e.name, sub: `${longDate(rebuyNight.s.date)} · finished ${fmtMoney(rebuyNight.e.net)}`, tone: "loss" });

  return out;
}

/** Look up a head-to-head from the perspective of player `x`. */
export function h2hFor(h2h: HeadToHead[], x: string, y: string) {
  const h = h2h.find((r) => (r.a === x && r.b === y) || (r.a === y && r.b === x));
  if (!h) return null;
  const flip = h.a !== x;
  return {
    sessions: h.sessions,
    xAbove: flip ? h.bAbove : h.aAbove,
    yAbove: flip ? h.aAbove : h.bAbove,
    ties: h.ties,
    xNet: flip ? h.bNet : h.aNet,
    yNet: flip ? h.aNet : h.bNet,
    flow: flip ? -h.flow : h.flow, // positive: x paid y
    sessionIds: h.sessionIds,
  };
}

/** 0 decimals for whole numbers of rebuys, 1 otherwise (avoids "44.0" from float noise). */
export const rebuyDecimals = (x: number) => (Math.abs(x - Math.round(x)) < 0.05 ? 0 : 1);
