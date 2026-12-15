import { randomUUID } from 'node:crypto';
import type { TeamMember } from '@/features/team/api/types';
import { inviteSchema, memberUpdateSchema } from '@/features/team/schemas/team';
import { getDb, newId, type StaffRecord } from '../db';
import {
  listParam,
  MockHttpError,
  notFound,
  paginate,
  parseBody,
  sortBy,
  type MockRoute
} from '../http';

function toMember(person: StaffRecord): TeamMember {
  const { sessions, invites } = getDb();
  const invite = [...invites].find(([, staffId]) => staffId === person.id)?.[0];
  return {
    ...person,
    activeSessions: [...sessions.values()].filter((s) => s.staffId === person.id).length,
    ...(invite && { previewInvitePath: `/auth/accept-invite?token=${invite}` })
  };
}

function findMember(id: string) {
  const person = getDb().staff.find((member) => member.id === id);
  if (!person) throw notFound('person');
  return person;
}

function endSessions(staffId: string) {
  const { sessions } = getDb();
  for (const [token, session] of sessions) if (session.staffId === staffId) sessions.delete(token);
}

function cancelInvites(staffId: string) {
  const { invites } = getDb();
  for (const [token, id] of invites) if (id === staffId) invites.delete(token);
}

const permission = 'team.manage' as const;

export const teamRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/team',
    permission,
    handle: ({ query }) => {
      const search = query.get('search')?.trim().toLowerCase() ?? '';
      const roles = listParam(query, 'role');
      const statuses = listParam(query, 'status');
      const matches = getDb().staff.filter(
        (person) =>
          `${person.name ?? ''} ${person.email}`.toLowerCase().includes(search) &&
          (!roles.length || roles.includes(person.role)) &&
          (!statuses.length || statuses.includes(person.status))
      );
      const fields = {
        name: (person: StaffRecord) => person.name ?? person.email,
        lastActiveAt: (person: StaffRecord) => person.lastActiveAt ?? ''
      };
      return paginate(sortBy(matches, query, fields, 'name.asc').map(toMember), query);
    }
  },
  {
    method: 'POST',
    path: '/admin/team',
    permission,
    handle: ({ body }) => {
      const { email, role } = parseBody(inviteSchema, body);
      const db = getDb();
      if (db.staff.some((person) => person.email === email)) {
        throw new MockHttpError(
          409,
          'EMAIL_IN_USE',
          'Someone with this email is already on the team'
        );
      }
      const person: StaffRecord = {
        id: newId('staff'),
        name: null,
        email,
        role,
        status: 'INVITED',
        lastActiveAt: null
      };
      db.staff.push(person);
      db.invites.set(randomUUID(), person.id);
      return toMember(person);
    }
  },
  {
    method: 'PATCH',
    path: '/admin/team/:id',
    permission,
    handle: ({ params, body, staff }) => {
      const person = findMember(params.id);
      const change = parseBody(memberUpdateSchema, body);
      // Covers the last Super Admin too: whoever is asking is one, and can't change themselves
      if (person.id === staff.id) {
        throw new MockHttpError(409, 'CANNOT_CHANGE_SELF', 'You can’t change your own access');
      }
      if (change.role) person.role = change.role;
      if (change.status === 'DEACTIVATED') {
        person.status = 'DEACTIVATED';
        endSessions(person.id);
        cancelInvites(person.id);
      }
      if (change.status === 'ACTIVE' && person.status === 'DEACTIVATED') {
        // Someone who never finished their invite needs a new one
        person.status = person.name ? 'ACTIVE' : 'INVITED';
        if (!person.name) getDb().invites.set(randomUUID(), person.id);
      }
      return toMember(person);
    }
  },
  {
    method: 'POST',
    path: '/admin/team/:id/revoke-sessions',
    permission,
    handle: ({ params }) => {
      const person = findMember(params.id);
      endSessions(person.id);
      return toMember(person);
    }
  }
];
