import type { Preferences } from '@/features/account/schemas/account';
import type { StaffNotification } from '@/features/notifications/api/types';
import { can } from '@/lib/permissions';
import { TOPICS } from '@/features/notifications/constants/topics';
import { getDb, newId } from './db';

export const DEFAULT_PREFERENCES: Preferences = {
  currency: null,
  notifications: {
    BILLING: ['IN_APP', 'EMAIL'],
    TEAM: ['IN_APP'],
    BOOKS: ['IN_APP', 'EMAIL']
  }
};

export const preferencesOf = (staffId: string) =>
  getDb().preferences.get(staffId) ?? DEFAULT_PREFERENCES;

type Message = Pick<StaffNotification, 'topic' | 'title' | 'body' | 'href'>;

/**
 * Tells people who may open what the message links to, and who want it in the app. `except` is
 * whoever did it, who doesn't need telling.
 */
export function notifyStaff(
  message: Message,
  { to, except }: { to?: string; except?: string } = {}
) {
  const db = getDb();
  for (const person of db.staff) {
    const isRecipient =
      person.status === 'ACTIVE' && person.id !== except && (!to || person.id === to);
    if (!isRecipient || !can(person.role, TOPICS[message.topic].permission)) continue;
    if (!preferencesOf(person.id).notifications[message.topic].includes('IN_APP')) continue;
    db.notifications.push({
      ...message,
      id: newId('note'),
      staffId: person.id,
      isRead: false,
      createdAt: new Date().toISOString()
    });
  }
}
