import type { Account } from '@/features/account/api/types';
import {
  passwordInputSchema,
  preferencesSchema,
  profileSchema
} from '@/features/account/schemas/account';
import { getDb, type AdminUserRecord } from '../db';
import { parseBody, type MockRoute } from '../http';
import { preferencesOf } from '../notify-users';

const otherSessions = (user: AdminUserRecord, token: string | undefined) =>
  [...getDb().sessions].filter(([key, session]) => session.userId === user.id && key !== token);

function toAccount(user: AdminUserRecord, token: string | undefined): Account {
  const { id, name, email, role } = user;
  return {
    id,
    name: name ?? email,
    email,
    role,
    otherSessions: otherSessions(user, token).length
  };
}

function endOtherSessions(user: AdminUserRecord, token: string | undefined) {
  for (const [key] of otherSessions(user, token)) getDb().sessions.delete(key);
}

export const accountRoutes: MockRoute[] = [
  { method: 'GET', path: '/admin/me', handle: ({ user, token }) => toAccount(user, token) },
  {
    method: 'PATCH',
    path: '/admin/me',
    handle: ({ user, token, body }) =>
      toAccount(Object.assign(user, parseBody(profileSchema, body)), token)
  },
  {
    method: 'POST',
    path: '/admin/me/password',
    handle: ({ user, token, body }) => {
      // Checked and then dropped: mock accounts have no password to compare with or replace
      parseBody(passwordInputSchema, body);
      endOtherSessions(user, token);
      return toAccount(user, token);
    }
  },
  {
    method: 'POST',
    path: '/admin/me/revoke-other-sessions',
    handle: ({ user, token }) => {
      endOtherSessions(user, token);
      return toAccount(user, token);
    }
  },
  {
    method: 'GET',
    path: '/admin/me/preferences',
    handle: ({ user }) => preferencesOf(user.id)
  },
  {
    method: 'PUT',
    path: '/admin/me/preferences',
    handle: ({ user, body }) => {
      const preferences = parseBody(preferencesSchema, body);
      getDb().preferences.set(user.id, preferences);
      return preferences;
    }
  }
];
