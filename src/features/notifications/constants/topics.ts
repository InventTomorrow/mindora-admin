import type { Icons } from '@/components/icons';
import type { Permission } from '@/lib/permissions';
import type { NotificationTopic } from '../api/types';

/** `permission` is what someone needs to open the screens these messages link to. */
export const TOPICS: Record<
  NotificationTopic,
  {
    label: string;
    category: string;
    description: string;
    icon: keyof typeof Icons;
    permission: Permission;
  }
> = {
  BOOKS: {
    label: 'Books assigned to you',
    category: 'Books',
    description: 'When someone asks you to work on a book.',
    icon: 'book',
    permission: 'books.manage'
  },
  BILLING: {
    label: 'Billing',
    category: 'Billing',
    description: 'Automatic invoices, payments and overdue invoices.',
    icon: 'invoice',
    permission: 'billing.manage'
  },
  TEAM: {
    label: 'Team',
    category: 'Team',
    description: 'When someone accepts an invite.',
    icon: 'teams',
    permission: 'team.manage'
  }
};
