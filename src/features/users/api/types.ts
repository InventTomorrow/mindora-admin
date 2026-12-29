import type { Invoice, Subscription } from '@/features/billing/api/types';
import type { Paginated } from '@/lib/api-types';
import type { Channel } from '@/lib/channels';
import type { Currency } from '@/lib/money';

/** UNVERIFIED: hasn't shown yet that the email is theirs. */
export const USER_STATUSES = ['ACTIVE', 'UNVERIFIED', 'SUSPENDED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Same values as the server's `Plan` enum: whether this reader has Premium right now. */
export const USER_PLANS = ['FREE', 'PREMIUM'] as const;
export type UserPlan = (typeof USER_PLANS)[number];

/** Someone who reads in the mobile app. Dashboard users are in features/team. */
export type User = {
  id: string;
  name: string;
  email: string;
  plan: UserPlan;
  status: UserStatus;
  emailVerifiedAt: string | null;
  joinedAt: string;
  /** Unpaid invoices, one entry per currency. */
  owes: { currency: Currency; total: number }[];
  hasOverdue: boolean;
  /** How this reader wants to hear about billing. They choose it in the app. */
  billingChannels: Channel[];
  countryCode?: string | null;
  preferredCurrency?: Currency | null;
};

export type UserDetail = User & {
  emailSent?: boolean;
  emailQueued?: boolean;
  suspension: { reason: string | null; at: string } | null;
  subscription: Subscription | null;
  invoices: Invoice[];
};

export type PasswordLink = {
  url: string;
  expiresAt: string;
  delivery: 'NOT_SENT' | 'QUEUED' | 'SENT' | 'FAILED';
};

export type UserFilters = {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  plan?: string;
  sort?: string;
};

export type UsersResponse = Paginated<User>;
