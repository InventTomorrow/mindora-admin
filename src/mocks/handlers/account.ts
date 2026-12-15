import type { Account } from '@/features/account/api/types';
import {
  passwordInputSchema,
  preferencesSchema,
  profileSchema
} from '@/features/account/schemas/account';
import { getDb, type StaffRecord } from '../db';
import { parseBody, type MockRoute } from '../http';
import { preferencesOf } from '../notify-staff';

const otherSessions = (staff: StaffRecord, token: string | undefined) =>
  [...getDb().sessions].filter(([key, session]) => session.staffId === staff.id && key !== token);

function toAccount(staff: StaffRecord, token: string | undefined): Account {
  const { id, name, email, role } = staff;
  return {
    id,
    name: name ?? email,
    email,
    role,
    otherSessions: otherSessions(staff, token).length
  };
}

function endOtherSessions(staff: StaffRecord, token: string | undefined) {
  for (const [key] of otherSessions(staff, token)) getDb().sessions.delete(key);
}

export const accountRoutes: MockRoute[] = [
  { method: 'GET', path: '/admin/me', handle: ({ staff, token }) => toAccount(staff, token) },
  {
    method: 'PATCH',
    path: '/admin/me',
    handle: ({ staff, token, body }) =>
      toAccount(Object.assign(staff, parseBody(profileSchema, body)), token)
  },
  {
    method: 'POST',
    path: '/admin/me/password',
    handle: ({ staff, token, body }) => {
      // Checked and then dropped: mock accounts have no password to compare with or replace
      parseBody(passwordInputSchema, body);
      endOtherSessions(staff, token);
      return toAccount(staff, token);
    }
  },
  {
    method: 'POST',
    path: '/admin/me/revoke-other-sessions',
    handle: ({ staff, token }) => {
      endOtherSessions(staff, token);
      return toAccount(staff, token);
    }
  },
  {
    method: 'GET',
    path: '/admin/me/preferences',
    handle: ({ staff }) => preferencesOf(staff.id)
  },
  {
    method: 'PUT',
    path: '/admin/me/preferences',
    handle: ({ staff, body }) => {
      const preferences = parseBody(preferencesSchema, body);
      getDb().preferences.set(staff.id, preferences);
      return preferences;
    }
  }
];
