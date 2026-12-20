import * as Crypto from 'expo-crypto';
import Storage from 'expo-sqlite/kv-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Expense, Group } from './money';

const GROUPS_KEY = 'splitit:groups:v1';
const CURRENCY_KEY = 'splitit:currency';

export const newId = () => Crypto.randomUUID();

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = Storage.getItemSync(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

type StoreValue = {
  groups: Group[];
  currency: string;
  setCurrency: (c: string) => void;
  getGroup: (id: string | undefined) => Group | undefined;
  saveGroup: (g: Group) => void;
  deleteGroup: (id: string) => void;
  upsertExpense: (groupId: string, e: Expense) => void;
  deleteExpense: (groupId: string, expenseId: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<Group[]>(() => loadJSON(GROUPS_KEY, []));
  const [currency, setCurrencyState] = useState<string>(() => loadJSON(CURRENCY_KEY, '$'));
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    Storage.setItem(GROUPS_KEY, JSON.stringify(groups)).catch((e) => console.warn('save failed', e));
  }, [groups]);

  const setCurrency = useCallback((c: string) => {
    setCurrencyState(c);
    Storage.setItem(CURRENCY_KEY, JSON.stringify(c)).catch(() => {});
  }, []);

  const updateGroup = useCallback((id: string, fn: (g: Group) => Group) => {
    setGroups((gs) => gs.map((g) => (g.id === id ? { ...fn(g), updatedAt: Date.now() } : g)));
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      groups: [...groups].sort((a, b) => b.updatedAt - a.updatedAt),
      currency,
      setCurrency,
      getGroup: (id) => groups.find((g) => g.id === id),
      saveGroup: (g) =>
        setGroups((gs) => {
          const now = Date.now();
          const next = { ...g, createdAt: g.createdAt || now, updatedAt: now };
          return gs.some((x) => x.id === g.id) ? gs.map((x) => (x.id === g.id ? next : x)) : [...gs, next];
        }),
      deleteGroup: (id) => setGroups((gs) => gs.filter((g) => g.id !== id)),
      upsertExpense: (groupId, e) =>
        updateGroup(groupId, (g) => {
          const stamped = { ...e, date: e.date || Date.now() };
          return {
            ...g,
            expenses: g.expenses.some((x) => x.id === e.id)
              ? g.expenses.map((x) => (x.id === e.id ? stamped : x))
              : [...g.expenses, stamped],
          };
        }),
      deleteExpense: (groupId, expenseId) =>
        updateGroup(groupId, (g) => ({ ...g, expenses: g.expenses.filter((x) => x.id !== expenseId) })),
    }),
    [groups, currency, setCurrency, updateGroup],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
