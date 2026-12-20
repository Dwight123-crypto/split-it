import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeBalances, formatMoney, parseAmount, settleUp, splitEqually, type Expense, type Member } from './money.ts';

const members: Member[] = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));
const exp = (paidBy: string, amount: number, ids: string[]): Expense => ({
  id: Math.random().toString(),
  kind: 'expense',
  description: 'x',
  amount,
  paidBy,
  splits: splitEqually(amount, ids),
  splitMode: 'equal',
  date: 0,
});

test('parseAmount', () => {
  assert.equal(parseAmount('12'), 1200);
  assert.equal(parseAmount('12.5'), 1250);
  assert.equal(parseAmount('1,234.56'), 123456);
  assert.equal(parseAmount('0.1'), 10);
  assert.equal(parseAmount('.5'), 50);
  assert.equal(parseAmount('0'), null);
  assert.equal(parseAmount(''), null);
  assert.equal(parseAmount('1.234'), null);
  assert.equal(parseAmount('abc'), null);
  assert.equal(parseAmount('-5'), null);
});

test('formatMoney', () => {
  assert.equal(formatMoney(123456, '₱'), '₱1,234.56');
  assert.equal(formatMoney(-50, '$'), '-$0.50');
});

test('splitEqually distributes remainder cents exactly', () => {
  const s = splitEqually(1000, ['a', 'b', 'c']);
  assert.deepEqual(s.map((x) => x.amount), [334, 333, 333]);
  assert.equal(s.reduce((t, x) => t + x.amount, 0), 1000);
  assert.deepEqual(splitEqually(100, []), []);
});

test('balances always sum to zero and settle fully', () => {
  const expenses = [exp('a', 12000, ['a', 'b', 'c', 'd']), exp('b', 3001, ['a', 'b', 'c']), exp('c', 999, ['c', 'd'])];
  const bal = computeBalances(members, expenses);
  assert.equal(Object.values(bal).reduce((t, v) => t + v, 0), 0);

  const transfers = settleUp(bal);
  assert.ok(transfers.length <= members.length - 1);
  const after = { ...bal };
  for (const t of transfers) {
    after[t.from] += t.amount;
    after[t.to] -= t.amount;
  }
  assert.ok(Object.values(after).every((v) => v === 0));
});

test('recording a payment clears the debt', () => {
  const expenses = [exp('a', 2000, ['a', 'b'])];
  const [t] = settleUp(computeBalances(members, expenses));
  assert.deepEqual(t, { from: 'b', to: 'a', amount: 1000 });
  const payment: Expense = { ...exp(t.from, t.amount, []), kind: 'payment', splits: [{ memberId: t.to, amount: t.amount }] };
  assert.deepEqual(settleUp(computeBalances(members, [...expenses, payment])), []);
});
