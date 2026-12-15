import type { Icons } from '@/components/icons';
import type { Permission } from '@/lib/permissions';

export interface NavItem {
  title: string;
  url: string;
  icon: keyof typeof Icons;
  shortcut?: [string, string];
  permission?: Permission;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}
