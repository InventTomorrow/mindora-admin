import type { StatusStyle } from '@/components/status-label';
import type { Category } from '../api/types';

/** Icons a top-level category can use. The stored value is the name in components/icons.tsx. */
export const CATEGORY_ICONS = [
  { value: 'rocket', label: 'Rocket' },
  { value: 'chess', label: 'Chess piece' },
  { value: 'megaphone', label: 'Megaphone' },
  { value: 'coins', label: 'Coins' },
  { value: 'teams', label: 'People' },
  { value: 'brain', label: 'Brain' },
  { value: 'bulb', label: 'Light bulb' },
  { value: 'book', label: 'Book' }
] as const;

export const getCategoryIcon = (name: string | null) =>
  CATEGORY_ICONS.find((icon) => icon.value === name)?.value ?? 'categories';

export function getVisibility({ status, visibleInApp }: Category): StatusStyle {
  if (status === 'ARCHIVED') return { label: 'Archived', icon: 'archive', tone: 'neutral' };
  if (status === 'INACTIVE') return { label: 'Hidden', icon: 'eyeOff', tone: 'neutral' };
  if (!visibleInApp) return { label: 'Hidden with its parent', icon: 'eyeOff', tone: 'neutral' };
  return { label: 'In the app', icon: 'mobile', tone: 'success' };
}
