// Web storage (used for browser previews and store screenshots). The Android app uses kv.ts.
export const kv = {
  getSync: (key: string): string | null => (typeof localStorage === 'undefined' ? null : localStorage.getItem(key)),
  set: async (key: string, value: string): Promise<void> => {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  },
};
