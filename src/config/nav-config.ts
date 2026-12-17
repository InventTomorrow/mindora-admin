import type { NavGroup } from '@/types';

export const HOME_PATH = '/dashboard/overview';

/**
 * Navigation for the sidebar and the Cmd+K menu, grouped as in the PRD. Add a screen here only
 * when it works. `permission` hides an item from roles that can't open it.
 */
export const navGroups: NavGroup[] = [
  {
    label: 'Workspace',
    items: [{ title: 'Dashboard', url: HOME_PATH, icon: 'dashboard', shortcut: ['g', 'd'] }]
  },
  {
    label: 'Content management',
    items: [
      { title: 'Books', url: '/dashboard/books', icon: 'book', shortcut: ['g', 'b'] },
      { title: 'Authors', url: '/dashboard/authors', icon: 'user', shortcut: ['g', 'a'] },
      {
        title: 'Categories and topics',
        url: '/dashboard/categories',
        icon: 'categories',
        shortcut: ['g', 'c']
      }
    ]
  },
  {
    label: 'Users and billing',
    items: [
      {
        title: 'Users',
        url: '/dashboard/users',
        icon: 'account',
        shortcut: ['g', 'u'],
        permission: 'users.manage'
      },
      {
        title: 'Plans',
        url: '/dashboard/plans',
        icon: 'pro',
        shortcut: ['g', 'p'],
        permission: 'billing.manage'
      },
      {
        title: 'Subscriptions',
        url: '/dashboard/subscriptions',
        icon: 'renew',
        shortcut: ['g', 's'],
        permission: 'billing.manage'
      },
      {
        title: 'Invoices',
        url: '/dashboard/invoices',
        icon: 'invoice',
        shortcut: ['g', 'i'],
        permission: 'billing.manage'
      }
    ]
  },
  {
    label: 'System management',
    items: [
      {
        title: 'Team and roles',
        url: '/dashboard/team',
        icon: 'teams',
        shortcut: ['g', 't'],
        permission: 'team.manage'
      },
      {
        title: 'Settings',
        url: '/dashboard/settings',
        icon: 'settings',
        shortcut: ['g', 'e'],
        permission: 'settings.manage'
      }
    ]
  }
];
