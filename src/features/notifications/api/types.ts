import type { Paginated } from '@/lib/api-types';

/** What staff can be told about. Each person chooses which ones in their preferences. */
export const NOTIFICATION_TOPICS = ['BILLING', 'TEAM', 'BOOKS'] as const;
export type NotificationTopic = (typeof NOTIFICATION_TOPICS)[number];

export type StaffNotification = {
  id: string;
  topic: NotificationTopic;
  title: string;
  body: string;
  /** Where to go in this app. */
  href: string;
  isRead: boolean;
  createdAt: string;
};

export type NotificationFilters = { page: number; pageSize: number; unread?: 'true' };
export type NotificationsResponse = Paginated<StaffNotification> & { unreadCount: number };
