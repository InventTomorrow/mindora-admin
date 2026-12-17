import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { deleteNotification, getNotifications, getUnreadCount, markRead } from './service';
import type { NotificationFilters } from './types';

const POLL_MS = 60_000;

export const notificationQueries = {
  all: () => ['notifications'] as const,
  list: (filters: NotificationFilters) =>
    queryOptions({
      queryKey: [...notificationQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getNotifications(filters, signal)
    }),
  unreadCount: () =>
    queryOptions({
      queryKey: [...notificationQueries.all(), 'unread-count'] as const,
      queryFn: ({ signal }) => getUnreadCount(signal),
      refetchInterval: POLL_MS
    })
};

export const notificationMutations = {
  markRead: () =>
    mutationOptions({
      scope: { id: 'notifications' },
      mutationFn: (ids?: string[]) => markRead(ids)
    }),
  remove: () => mutationOptions({ scope: { id: 'notifications' }, mutationFn: deleteNotification })
};
