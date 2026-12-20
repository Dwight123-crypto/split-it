// Native storage: SQLite-backed key-value store. kv.web.ts swaps in localStorage for the browser.
import Storage from 'expo-sqlite/kv-store';

export const kv = {
  getSync: (key: string): string | null => Storage.getItemSync(key),
  set: (key: string, value: string): Promise<void> => Storage.setItem(key, value),
};
