import { apiClient, toSearchParams } from '@/lib/api-client';
import type { NotificationFilters, NotificationsResponse } from './types';

type UnreadCount = { count: number };

export const getNotifications = (filters: NotificationFilters, signal?: AbortSignal) =>
  apiClient<NotificationsResponse>(`/admin/notifications?${toSearchParams(filters)}`, { signal });
export const getUnreadCount = (signal?: AbortSignal) =>
  apiClient<UnreadCount>('/admin/notifications/unread-count', { signal });

/** Leave `ids` out to mark every notification as read. */
export const markRead = (ids?: string[]) =>
  apiClient<UnreadCount>('/admin/notifications/read', {
    method: 'POST',
    body: JSON.stringify({ ids })
  });

export const deleteNotification = (id: string) =>
  apiClient<void>(`/admin/notifications/${id}`, { method: 'DELETE' });
