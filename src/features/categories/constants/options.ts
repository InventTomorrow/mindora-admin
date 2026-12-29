import type { StatusStyle } from '@/components/status-label';
import type { Category } from '../api/types';

/** Category icon keys from the shared icon registry. */
export const CATEGORY_ICONS = [
  { value: 'rocket', label: 'Rocket' },
  { value: 'chess', label: 'Chess piece' },
  { value: 'megaphone', label: 'Megaphone' },
  { value: 'coins', label: 'Coins' },
  { value: 'teams', label: 'People' },
  { value: 'brain', label: 'Brain' },
  { value: 'bulb', label: 'Light bulb' },
  { value: 'book', label: 'Book' },
  { value: 'laptop', label: 'Technology' },
  { value: 'code', label: 'Programming' },
  { value: 'chart', label: 'Business chart' },
  { value: 'trendingUp', label: 'Growth' },
  { value: 'creditCard', label: 'Personal finance' },
  { value: 'palette', label: 'Art and design' },
  { value: 'music', label: 'Music' },
  { value: 'media', label: 'Photography' },
  { value: 'video', label: 'Film and video' },
  { value: 'pizza', label: 'Food' },
  { value: 'chat', label: 'Communication' },
  { value: 'sun', label: 'Wellbeing' },
  { value: 'moon', label: 'Sleep and rest' },
  { value: 'calendar', label: 'History and dates' },
  { value: 'clock', label: 'Time management' },
  { value: 'forms', label: 'Notes and guides' },
  { value: 'listCheck', label: 'Habits and productivity' },
  { value: 'sparkles', label: 'Creativity' },
  { value: 'star', label: 'Achievement' },
  { value: 'pro', label: 'Leadership' },
  { value: 'workspace', label: 'Work and careers' },
  { value: 'categories', label: 'General category' }
] as const;

export const getCategoryIcon = (name: string | null) =>
  CATEGORY_ICONS.find((icon) => icon.value === name)?.value ?? 'categories';

export function getVisibility({ status, visibleInApp }: Category): StatusStyle {
  if (status === 'ARCHIVED') return { label: 'Archived', icon: 'archive', tone: 'neutral' };
  if (status === 'INACTIVE') return { label: 'Hidden', icon: 'eyeOff', tone: 'neutral' };
  if (!visibleInApp) return { label: 'Hidden with its parent', icon: 'eyeOff', tone: 'neutral' };
  return { label: 'In the app', icon: 'mobile', tone: 'success' };
}
