import 'server-only';
import { toSearchParams } from '@/lib/api-client';
import { backendFetch } from '@/lib/server/backend';
import type { NotificationFilters, NotificationsResponse } from './types';

export const getNotifications = (filters: NotificationFilters) =>
  backendFetch<NotificationsResponse>(`/admin/notifications?${toSearchParams(filters)}`);
