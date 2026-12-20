import { useColorScheme } from 'react-native';

const light = {
  bg: '#F4F6F8',
  card: '#FFFFFF',
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  primary: '#0F766E',
  onPrimary: '#FFFFFF',
  primarySoft: '#CCFBF1',
  positive: '#15803D',
  negative: '#B91C1C',
  danger: '#DC2626',
};

const dark: typeof light = {
  bg: '#0B0F14',
  card: '#161C24',
  text: '#F3F4F6',
  muted: '#9CA3AF',
  border: '#273140',
  primary: '#2DD4BF',
  onPrimary: '#042F2B',
  primarySoft: '#123B37',
  positive: '#4ADE80',
  negative: '#F87171',
  danger: '#F87171',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const CURRENCIES = ['$', '€', '£', '₱', '¥', '₹', '₩', '₫', 'RM', 'R$', 'A$', 'C$'];

const AVATAR_COLORS = ['#0F766E', '#7C3AED', '#DB2777', '#EA580C', '#2563EB', '#65A30D', '#0891B2', '#9333EA'];

export function avatarColor(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}
