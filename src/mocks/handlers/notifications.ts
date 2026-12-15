import * as z from 'zod';
import type { NotificationsResponse, StaffNotification } from '@/features/notifications/api/types';
import { getDb, type NotificationRecord } from '../db';
import { notFound, paginate, parseBody, type MockRoute } from '../http';

const mine = (staffId: string) => getDb().notifications.filter((n) => n.staffId === staffId);

const countUnread = (staffId: string) => mine(staffId).filter((n) => !n.isRead).length;

const toNotification = ({ staffId: _, ...notification }: NotificationRecord): StaffNotification =>
  notification;

/** No `ids` means every unread one. */
const readSchema = z.object({ ids: z.array(z.string()).max(100).optional() });

export const notificationRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/notifications',
    handle: ({ query, staff }): NotificationsResponse => {
      const onlyUnread = query.get('unread') === 'true';
      const newestFirst = mine(staff.id)
        .filter((n) => !onlyUnread || !n.isRead)
        .toReversed()
        .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(toNotification);
      return { ...paginate(newestFirst, query), unreadCount: countUnread(staff.id) };
    }
  },
  {
    method: 'GET',
    path: '/admin/notifications/unread-count',
    handle: ({ staff }) => ({ count: countUnread(staff.id) })
  },
  {
    method: 'POST',
    path: '/admin/notifications/read',
    handle: ({ body, staff }) => {
      const { ids } = parseBody(readSchema, body);
      for (const notification of mine(staff.id)) {
        if (!ids || ids.includes(notification.id)) notification.isRead = true;
      }
      return { count: countUnread(staff.id) };
    }
  },
  {
    method: 'DELETE',
    path: '/admin/notifications/:id',
    handle: ({ params, staff }) => {
      const db = getDb();
      const notification = mine(staff.id).find((n) => n.id === params.id);
      if (!notification) throw notFound('notification');
      db.notifications = db.notifications.filter((n) => n !== notification);
    }
  }
];
