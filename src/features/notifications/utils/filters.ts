import type { NotificationFilters } from '../api/types';

/** The page prefetches with the same filters the list then reads with. */
export const toNotificationFilters = (page: number, unread: boolean): NotificationFilters => ({
  page,
  pageSize: 20,
  ...(unread && { unread: 'true' })
});
