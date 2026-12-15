import { randomUUID } from 'node:crypto';
import type { CurrentStaff, InvitePreview, SessionResponse } from '@/features/auth/api/types';
import { acceptInviteSchema, mockSignInSchema } from '@/features/auth/schemas/auth';
import { getDb, type StaffRecord } from '../db';
import { MockHttpError, parseBody, type MockRoute } from '../http';
import { notifyStaff } from '../notify-staff';

const SESSION_HOURS = 12;

const toCurrentStaff = ({ id, name, email, role }: StaffRecord): CurrentStaff => ({
  id,
  name: name ?? email,
  email,
  role
});

function startSession(staff: StaffRecord): SessionResponse {
  const token = randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3_600_000).toISOString();
  getDb().sessions.set(token, { staffId: staff.id, expiresAt });
  return { token, expiresAt, staff: toCurrentStaff(staff) };
}

function findInvite(token: string) {
  const db = getDb();
  const staffId = db.invites.get(token);
  const staff = db.staff.find((person) => person.id === staffId && person.status === 'INVITED');
  if (!staff) {
    throw new MockHttpError(404, 'INVITE_INVALID', 'This invite has expired or was already used');
  }
  return staff;
}

export const authRoutes: MockRoute[] = [
  {
    method: 'POST',
    path: '/admin/auth/mock-login',
    isPublic: true,
    handle: ({ body }) => {
      const { role } = parseBody(mockSignInSchema, body);
      const staff = getDb().staff.find((p) => p.role === role && p.status === 'ACTIVE');
      if (!staff) {
        throw new MockHttpError(403, 'ACCOUNT_DEACTIVATED', 'No active person has this role');
      }
      return startSession(staff);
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
  { method: 'GET', path: '/admin/auth/me', handle: ({ staff }) => toCurrentStaff(staff) },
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
      const { token, name } = parseBody(acceptInviteSchema, body);
      const staff = findInvite(token);
      Object.assign(staff, { name, status: 'ACTIVE' });
      getDb().invites.delete(token);
      notifyStaff(
        {
          topic: 'TEAM',
          title: `${name} joined the team`,
          body: 'They accepted their invite and can sign in.',
          href: '/dashboard/team'
        },
        { except: staff.id }
      );
      return startSession(staff);
    }
  }
];
