import type { Preferences } from '@/features/account/schemas/account';
import type { UserNotification } from '@/features/notifications/api/types';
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

export const preferencesOf = (userId: string) =>
  getDb().preferences.get(userId) ?? DEFAULT_PREFERENCES;

type Message = Pick<UserNotification, 'topic' | 'title' | 'body' | 'href'>;

/**
 * Tells people who may open what the message links to, and who want it in the app. `except` is
 * whoever did it, who doesn't need telling.
 */
export function notifyUsers(
  message: Message,
  { to, except }: { to?: string; except?: string } = {}
) {
  const db = getDb();
  for (const person of db.adminUsers) {
    const isRecipient =
      person.status === 'ACTIVE' && person.id !== except && (!to || person.id === to);
    if (!isRecipient || !can(person.role, TOPICS[message.topic].permission)) continue;
    if (!preferencesOf(person.id).notifications[message.topic].includes('IN_APP')) continue;
    db.notifications.push({
      ...message,
      id: newId('note'),
      userId: person.id,
      isRead: false,
      createdAt: new Date().toISOString()
    });
  }
}
