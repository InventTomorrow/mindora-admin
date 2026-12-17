import * as z from 'zod';
import type { NotificationsResponse, UserNotification } from '@/features/notifications/api/types';
import { getDb, type NotificationRecord } from '../db';
import { notFound, paginate, parseBody, type MockRoute } from '../http';

const mine = (userId: string) => getDb().notifications.filter((n) => n.userId === userId);

const countUnread = (userId: string) => mine(userId).filter((n) => !n.isRead).length;

const toNotification = ({ userId: _, ...notification }: NotificationRecord): UserNotification =>
  notification;

/** No `ids` means every unread one. */
const readSchema = z.object({ ids: z.array(z.string()).max(100).optional() });

export const notificationRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/notifications',
    handle: ({ query, user }): NotificationsResponse => {
      const onlyUnread = query.get('unread') === 'true';
      const newestFirst = mine(user.id)
        .filter((n) => !onlyUnread || !n.isRead)
        .toReversed()
        .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(toNotification);
      return { ...paginate(newestFirst, query), unreadCount: countUnread(user.id) };
    }
  },
  {
    method: 'GET',
    path: '/admin/notifications/unread-count',
    handle: ({ user }) => ({ count: countUnread(user.id) })
  },
  {
    method: 'POST',
    path: '/admin/notifications/read',
    handle: ({ body, user }) => {
      const { ids } = parseBody(readSchema, body);
      for (const notification of mine(user.id)) {
        if (!ids || ids.includes(notification.id)) notification.isRead = true;
      }
      return { count: countUnread(user.id) };
    }
  },
  {
    method: 'DELETE',
    path: '/admin/notifications/:id',
    handle: ({ params, user }) => {
      const db = getDb();
      const notification = mine(user.id).find((n) => n.id === params.id);
      if (!notification) throw notFound('notification');
      db.notifications = db.notifications.filter((n) => n !== notification);
    }
  }
];
