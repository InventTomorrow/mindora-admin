import type { User, UserDetail, UserStatus } from '@/features/users/api/types';
import { suspensionSchema, userInputSchema, userUpdateSchema } from '@/features/users/schemas/user';
import type { Currency } from '@/lib/money';
import { isOverdue, toInvoice, toSubscription, totalOf } from '../billing';
import { getDb, newId, type UserRecord } from '../db';
import {
  listParam,
  MockHttpError,
  notFound,
  paginate,
  parseBody,
  sortBy,
  type MockRoute
} from '../http';

const subscriptionOf = (userId: string) => getDb().subscriptions.find((s) => s.userId === userId);

const invoicesOf = (userId: string) => getDb().invoices.filter((i) => i.userId === userId);

const statusOf = ({ suspension, emailVerifiedAt }: UserRecord): UserStatus => {
  if (suspension) return 'SUSPENDED';
  return emailVerifiedAt ? 'ACTIVE' : 'UNVERIFIED';
};

function assertEmailIsFree(email: string, exceptId?: string) {
  if (getDb().users.some((user) => user.email === email && user.id !== exceptId)) {
    throw new MockHttpError(409, 'EMAIL_TAKEN', 'Another user already has this email');
  }
}

function toUser({ suspension, ...user }: UserRecord): User {
  const unpaid = invoicesOf(user.id).filter((invoice) => invoice.status === 'UNPAID');
  const owes = new Map<Currency, number>();
  for (const invoice of unpaid) {
    owes.set(invoice.currency, (owes.get(invoice.currency) ?? 0) + totalOf(invoice));
  }
  return {
    ...user,
    plan: ['ACTIVE', 'ENDING'].includes(subscriptionOf(user.id)?.status ?? '') ? 'PREMIUM' : 'FREE',
    status: statusOf({ suspension, ...user }),
    owes: [...owes].map(([currency, total]) => ({ currency, total })),
    hasOverdue: unpaid.some(isOverdue)
  };
}

function toDetail(user: UserRecord): UserDetail {
  const subscription = subscriptionOf(user.id);
  return {
    ...toUser(user),
    suspension: user.suspension,
    subscription: subscription ? toSubscription(subscription) : null,
    invoices: invoicesOf(user.id).map(toInvoice).toReversed()
  };
}

function findUser(id: string) {
  const user = getDb().users.find((u) => u.id === id);
  if (!user) throw notFound('user');
  return user;
}

const permission = 'users.manage' as const;

export const userRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/users',
    permission,
    handle: ({ query }) => {
      const search = query.get('search')?.trim().toLowerCase() ?? '';
      const plans = listParam(query, 'plan');
      const statuses = listParam(query, 'status');
      const matches = getDb()
        .users.map(toUser)
        .filter(
          (user) =>
            `${user.name} ${user.email}`.toLowerCase().includes(search) &&
            (!plans.length || plans.includes(user.plan)) &&
            (!statuses.length || statuses.includes(user.status))
        );
      const fields = {
        name: (user: User) => user.name,
        joinedAt: (user: User) => user.joinedAt
      };
      return paginate(sortBy(matches, query, fields, 'joinedAt.desc'), query);
    }
  },
  {
    method: 'POST',
    path: '/admin/users/:id/password-link',
    permission,
    handle: ({ params, body }) => {
      const user = findUser(params.id);
      if (user.suspension) throw notFound('user');
      const sendEmail = (body as { sendEmail: boolean }).sendEmail;
      return {
        url: `http://localhost:8081/reset-password?token=${newId('password')}`,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        delivery: sendEmail ? 'SENT' : 'NOT_SENT'
      };
    }
  },
  {
    method: 'POST',
    path: '/admin/users',
    permission,
    handle: ({ body }) => {
      const { emailVerified, ...input } = parseBody(userInputSchema, body);
      assertEmailIsFree(input.email);
      const now = new Date().toISOString();
      const user: UserRecord = {
        ...input,
        id: newId('user'),
        emailVerifiedAt: emailVerified ? now : null,
        joinedAt: now,
        suspension: null,
        billingChannels: ['IN_APP', 'EMAIL']
      };
      getDb().users.push(user);
      return toDetail(user);
    }
  },
  {
    method: 'GET',
    path: '/admin/users/:id',
    permission,
    handle: ({ params }) => toDetail(findUser(params.id))
  },
  {
    method: 'PATCH',
    path: '/admin/users/:id',
    permission,
    handle: ({ params, body }) => {
      const user = findUser(params.id);
      const { name = user.name, email = user.email } = parseBody(userUpdateSchema, body);
      assertEmailIsFree(email, user.id);
      // A new address hasn't been shown to be theirs yet
      if (email !== user.email) user.emailVerifiedAt = null;
      return toDetail(Object.assign(user, { name, email }));
    }
  },
  {
    method: 'POST',
    path: '/admin/users/:id/verify-email',
    permission,
    handle: ({ params }) => {
      const user = findUser(params.id);
      user.emailVerifiedAt ??= new Date().toISOString();
      return toDetail(user);
    }
  },
  {
    method: 'POST',
    path: '/admin/users/:id/send-verification',
    permission,
    handle: ({ params }) => {
      if (!findUser(params.id).emailVerifiedAt) return;
      throw new MockHttpError(409, 'ALREADY_VERIFIED', 'This email is already verified');
    }
  },
  // Nothing is emailed here, and the mock keeps no sessions for readers
  {
    method: 'POST',
    path: '/admin/users/:id/send-password-link',
    permission,
    handle: ({ params }) => void findUser(params.id)
  },
  {
    method: 'POST',
    path: '/admin/users/:id/revoke-sessions',
    permission,
    handle: ({ params }) => void findUser(params.id)
  },
  {
    method: 'DELETE',
    path: '/admin/users/:id',
    permission,
    handle: ({ params }) => {
      const db = getDb();
      const user = findUser(params.id);
      const owes = invoicesOf(user.id).some((invoice) => invoice.status === 'UNPAID');
      if (owes || subscriptionOf(user.id)?.biller === 'DIRECT') {
        throw new MockHttpError(
          409,
          'USER_HAS_BILLING',
          `${user.name} has a subscription or an unpaid invoice. End those first`
        );
      }
      // The account goes; the invoices stay, saying who they were for
      for (const invoice of invoicesOf(user.id)) {
        invoice.billedTo = { name: user.name, email: user.email };
      }
      db.subscriptions = db.subscriptions.filter((s) => s.userId !== user.id);
      db.reviews = db.reviews.filter((review) => review.userId !== user.id);
      db.users = db.users.filter((u) => u !== user);
    }
  },
  {
    method: 'PATCH',
    path: '/admin/users/:id/suspension',
    permission,
    handle: ({ params, body }) => {
      const user = findUser(params.id);
      const { suspended, reason } = parseBody(suspensionSchema, body);
      user.suspension = suspended ? { reason, at: new Date().toISOString() } : null;
      return toDetail(user);
    }
  }
];
