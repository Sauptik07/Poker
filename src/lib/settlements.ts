export interface PlayerNet {
  playerId: string;
  netDollars: number;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

/**
 * Splitwise-style minimized transfer algorithm.
 * Takes each player's net P&L and computes the minimum set of transfers
 * to settle all debts.
 */
export function calculateSettlements(players: PlayerNet[]): Settlement[] {
  const debtors: { playerId: string; amount: number }[] = [];
  const creditors: { playerId: string; amount: number }[] = [];

  for (const p of players) {
    if (p.netDollars < 0) {
      debtors.push({ playerId: p.playerId, amount: Math.abs(p.netDollars) });
    } else if (p.netDollars > 0) {
      creditors.push({ playerId: p.playerId, amount: p.netDollars });
    }
  }

  // Sort descending by amount for greedy matching
  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const transfer = Math.min(debtors[i].amount, creditors[j].amount);
    const rounded = Math.round(transfer * 100) / 100;

    if (rounded > 0) {
      settlements.push({
        from: debtors[i].playerId,
        to: creditors[j].playerId,
        amount: rounded,
      });
    }

    debtors[i].amount -= transfer;
    creditors[j].amount -= transfer;

    if (debtors[i].amount < 0.01) i++;
    if (creditors[j].amount < 0.01) j++;
  }

  return settlements;
}
