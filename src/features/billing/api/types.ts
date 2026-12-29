import type { NamedRef, Paginated } from '@/lib/api-types';
import type { CalendarDate } from '@/lib/calendar-date';
import type { Channel } from '@/lib/channels';
import type { Currency } from '@/lib/money';

export const PLAN_INTERVALS = ['MONTH', 'YEAR'] as const;
export type PlanInterval = (typeof PLAN_INTERVALS)[number];

export const PLAN_STATUSES = ['ACTIVE', 'ARCHIVED'] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export const PLAN_VISIBILITIES = ['PUBLIC', 'PRIVATE'] as const;

export type RegionalPrice = {
  currency: Currency;
  price: number;
  /** Set by hand, so a new main price doesn't change it. */
  isCustom: boolean;
};

export type ExchangeRates = {
  asOf: CalendarDate;
  /** Who published them. */
  source: string;
  /** How much of each currency one unit of the same base buys. */
  rates: Record<Currency, number>;
};

export type Plan = {
  id: string;
  name: string;
  /** What's included, one short line each, in the order readers see them. */
  features: string[];
  featureIds: string[];
  /** The main price, in cents, used when there is no regional price. */
  price: number;
  currency: Currency;
  /** The same plan in other currencies. One that isn't listed isn't offered in that currency. */
  prices: RegionalPrice[];
  interval: PlanInterval;
  status: PlanStatus;
  visibility: (typeof PLAN_VISIBILITIES)[number];
  subscriberCount: number;
};

export type UserRef = {
  id: string;
  name: string;
  email: string;
  /** Their account is gone. Invoices still say who they were for. */
  isDeleted?: boolean;
};

/**
 * DIRECT: we bill with an invoice at the end of each period. STORE: Apple or Google has already
 * charged the reader, so an invoice would charge them twice.
 */
export const BILLERS = ['DIRECT', 'STORE'] as const;
export type Biller = (typeof BILLERS)[number];

export const SUBSCRIPTION_STATUSES = ['ACTIVE', 'SCHEDULED', 'ENDING', 'ENDED'] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export type Subscription = {
  id: string;
  user: UserRef;
  plan: NamedRef;
  biller: Biller;
  invoiceManaged?: boolean;
  /** ENDING: cancelled, and runs until the period is over. */
  status: SubscriptionStatus;
  /** What this reader pays. Fixed when they subscribed; later plan prices don't change it. */
  price: number | null;
  currency: Currency | null;
  interval: PlanInterval | null;
  startedOn: CalendarDate | null;
  periodStart: CalendarDate | null;
  periodEnd: CalendarDate | null;
};

export const INVOICE_STATUSES = ['UNPAID', 'PAID', 'CANCELLED'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export type InvoiceLine = { description: string; quantity: number; unitPrice: number };

/** ONLINE is set when the reader pays in the app. Dashboard users record the rest. */
export const MANUAL_PAYMENT_METHODS = ['BANK_TRANSFER', 'CASH', 'CARD', 'OTHER'] as const;
export type PaymentMethod = 'ONLINE' | (typeof MANUAL_PAYMENT_METHODS)[number];

export type Delivery = {
  id?: string;
  channel: Channel;
  kind: 'INVOICE' | 'REMINDER';
  status: 'QUEUED' | 'SENT' | 'FAILED';
  at: string;
};

export type Invoice = {
  id: string;
  number: string;
  user: UserRef;
  /** SUBSCRIPTION invoices are made automatically at the end of a period. */
  source: 'MANUAL' | 'SUBSCRIPTION';
  requestedByReader?: boolean;
  status: InvoiceStatus;
  /** Unpaid, and its due date has passed. */
  isOverdue: boolean;
  currency: Currency;
  /** The plan it was made for. Its line comes first. */
  plan: NamedRef | null;
  planInterval?: PlanInterval | null;
  lines: InvoiceLine[];
  total: number;
  note: string | null;
  issuedOn: CalendarDate;
  dueOn: CalendarDate;
  period: { start: CalendarDate; end: CalendarDate } | null;
  payment: {
    method: PaymentMethod;
    paidOn: CalendarDate;
    reference: string | null;
    recordedBy: NamedRef | null;
  } | null;
  cancelReason: string | null;
  deliveries: Delivery[];
  createdBy: NamedRef | null;
};

export type InvoiceFilters = {
  delivery?: string;
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  source?: string;
  sort?: string;
};

export type InvoicesResponse = Paginated<Invoice> & {
  /** Unpaid totals for the whole account, not only this page. One entry per currency. */
  outstanding: { currency: Currency; total: number; overdue: number; count: number }[];
};

export type SubscriptionFilters = {
  page: number;
  pageSize: number;
  search?: string;
  status?: string;
  biller?: string;
  sort?: string;
};

export type SubscriptionsResponse = Paginated<Subscription>;
