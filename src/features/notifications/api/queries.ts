import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { deleteNotification, getNotifications, getUnreadCount, markRead } from './service';
import type { NotificationFilters } from './types';

const POLL_MS = 60_000;

export const notificationQueries = {
  all: () => ['notifications'] as const,
  list: (filters: NotificationFilters) =>
    queryOptions({
      queryKey: [...notificationQueries.all(), 'list', filters] as const,
      queryFn: () => getNotifications(filters)
    }),
  unreadCount: () =>
    queryOptions({
      queryKey: [...notificationQueries.all(), 'unread-count'] as const,
      queryFn: getUnreadCount,
      refetchInterval: POLL_MS
    })
};

export const notificationMutations = {
  markRead: () => mutationOptions({ mutationFn: (ids?: string[]) => markRead(ids) }),
  remove: () => mutationOptions({ mutationFn: deleteNotification })
};
