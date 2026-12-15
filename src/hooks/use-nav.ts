import type { NavGroup, NavItem } from '@/types';

// These helpers remain as stable call sites for the sidebar and Cmd+K menu.
// The admin demo has no authentication or role-based navigation filtering.
export function useFilteredNavItems(items: NavItem[]) {
  return items;
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  return groups;
}
