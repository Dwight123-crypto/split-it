// Pure money + settlement logic. All amounts are integer cents to avoid float drift.

export type Member = { id: string; name: string };
export type Share = { memberId: string; amount: number };

export type Expense = {
  id: string;
  /** 'payment' = one member paying another back (a settlement). */
  kind: 'expense' | 'payment';
  description: string;
  amount: number;
  paidBy: string;
  splits: Share[];
  splitMode: 'equal' | 'exact';
  date: number;
};

export type Group = {
  id: string;
  name: string;
  currency: string;
  members: Member[];
  expenses: Expense[];
  createdAt: number;
  updatedAt: number;
};

export type Transfer = { from: string; to: string; amount: number };

/** Parses user input like "12", "12.5", "1,234.50" into cents. Returns null if invalid or <= 0. */
export function parseAmount(input: string): number | null {
  const s = input.replace(/[,\s]/g, '');
  if (!/^\d*\.?\d{0,2}$/.test(s) || s === '' || s === '.') return null;
  const cents = Math.round(parseFloat(s) * 100);
  return Number.isFinite(cents) && cents > 0 ? cents : null;
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function formatMoney(cents: number, currency: string): string {
  const abs = Math.abs(cents) / 100;
  const n = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${cents < 0 ? '-' : ''}${currency}${n}`;
}

/** Splits total across ids; leftover cents go to the first members so the sum is exact. */
export function splitEqually(total: number, ids: string[]): Share[] {
  if (ids.length === 0) return [];
  const base = Math.floor(total / ids.length);
  let rem = total - base * ids.length;
  return ids.map((memberId) => ({ memberId, amount: base + (rem-- > 0 ? 1 : 0) }));
}

/** Net balance per member: positive = is owed money, negative = owes money. */
export function computeBalances(members: Member[], expenses: Expense[]): Record<string, number> {
  const bal: Record<string, number> = {};
  for (const m of members) bal[m.id] = 0;
  for (const e of expenses) {
    bal[e.paidBy] = (bal[e.paidBy] ?? 0) + e.amount;
    for (const s of e.splits) bal[s.memberId] = (bal[s.memberId] ?? 0) - s.amount;
  }
  return bal;
}

/** Greedy settlement: largest debtor pays largest creditor. At most n-1 transfers. */
export function settleUp(balances: Record<string, number>): Transfer[] {
  const creditors = Object.entries(balances).filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
  const debtors = Object.entries(balances).filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
  creditors.sort((a, b) => b.v - a.v);
  debtors.sort((a, b) => b.v - a.v);
  const out: Transfer[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].v, creditors[j].v);
    if (amount > 0) out.push({ from: debtors[i].id, to: creditors[j].id, amount });
    debtors[i].v -= amount;
    creditors[j].v -= amount;
    if (debtors[i].v === 0) i++;
    if (creditors[j].v === 0) j++;
  }
  return out;
}

export function totalSpent(expenses: Expense[]): number {
  return expenses.filter((e) => e.kind === 'expense').reduce((sum, e) => sum + e.amount, 0);
}

export function isMemberUsed(memberId: string, expenses: Expense[]): boolean {
  return expenses.some((e) => e.paidBy === memberId || e.splits.some((s) => s.memberId === memberId && s.amount > 0));
}

export function summaryText(group: Group): string {
  const name = (id: string) => group.members.find((m) => m.id === id)?.name ?? '?';
  const fmt = (c: number) => formatMoney(c, group.currency);
  const bal = computeBalances(group.members, group.expenses);
  const transfers = settleUp(bal);
  const lines = [
    `${group.name}: Split It summary`,
    `Total spent: ${fmt(totalSpent(group.expenses))}`,
    '',
    'Balances:',
    ...group.members.map((m) => {
      const v = bal[m.id] ?? 0;
      return `• ${m.name}: ${v > 0 ? `gets back ${fmt(v)}` : v < 0 ? `owes ${fmt(-v)}` : 'settled up'}`;
    }),
    '',
    transfers.length ? 'To settle up:' : 'Everyone is settled up!',
    ...transfers.map((t) => `• ${name(t.from)} pays ${name(t.to)} ${fmt(t.amount)}`),
  ];
  return lines.join('\n');
}
