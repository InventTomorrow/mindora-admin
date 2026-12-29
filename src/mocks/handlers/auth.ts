import { randomUUID } from 'node:crypto';
import type { CurrentUser, InvitePreview, SessionResponse } from '@/features/auth/api/types';
import {
  acceptInviteSchema,
  MIN_PASSWORD_LENGTH,
  mockSignInSchema
} from '@/features/auth/schemas/auth';
import { getDb, type AdminUserRecord } from '../db';
import { MockHttpError, parseBody, type MockRoute } from '../http';
import { notifyUsers } from '../notify-users';

const SESSION_HOURS = 12;

const toCurrentUser = ({ id, name, email, role }: AdminUserRecord): CurrentUser => ({
  id,
  name: name ?? email,
  email,
  role
});

function startSession(user: AdminUserRecord): SessionResponse {
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3_600_000).toISOString();
  getDb().sessions.set(token, { userId: user.id, expiresAt });
  return { token, expiresAt, user: toCurrentUser(user) };
}

function findInvite(token: string) {
  const db = getDb();
  const userId = db.invites.get(token);
  const user = db.adminUsers.find((person) => person.id === userId && person.status === 'INVITED');
  if (!user) {
    throw new MockHttpError(404, 'INVITE_INVALID', 'This invite has expired or was already used');
  }
  return user;
}

export const authRoutes: MockRoute[] = [
  {
    method: 'POST',
    path: '/admin/auth/mock-login',
    isPublic: true,
    handle: ({ body }) => {
      const { role } = parseBody(mockSignInSchema, body);
      const user = getDb().adminUsers.find((p) => p.role === role && p.status === 'ACTIVE');
      if (!user) {
        throw new MockHttpError(403, 'ACCOUNT_DEACTIVATED', 'No active person has this role');
      }
      return startSession(user);
    }
  },
  {
    method: 'POST',
    path: '/admin/auth/logout',
    isPublic: true,
    handle: ({ token }) => {
      if (token) getDb().sessions.delete(token);
    }
  },
  { method: 'GET', path: '/admin/auth/me', handle: ({ user }) => toCurrentUser(user) },
  {
    method: 'GET',
    path: '/admin/invites/:token',
    isPublic: true,
    handle: ({ params }): InvitePreview => {
      const { email, role } = findInvite(params.token);
      return { email, role };
    }
  },
  {
    method: 'POST',
    path: '/admin/invites/accept',
    isPublic: true,
    handle: ({ body }) => {
      // The password is checked and then dropped: the mock has nothing to protect with it
      const { token, name, password } = parseBody(acceptInviteSchema, body);
      const user = findInvite(token);
      if (!name || password.length < MIN_PASSWORD_LENGTH) {
        throw new MockHttpError(422, 'VALIDATION_FAILED', 'Enter your name and a longer password');
      }
      Object.assign(user, { name, status: 'ACTIVE' });
      getDb().invites.delete(token);
      notifyUsers(
        {
          topic: 'TEAM',
          title: `${name} joined the team`,
          body: 'They accepted their invite and can sign in.',
          href: '/dashboard/team'
        },
        { except: user.id }
      );
      return startSession(user);
    }
  }
];
