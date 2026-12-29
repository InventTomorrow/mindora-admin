import type { StatusStyle } from '@/components/status-label';
import { CHANNELS, CHANNEL_LABELS } from '@/lib/channels';
import {
  BILLERS,
  INVOICE_STATUSES,
  MANUAL_PAYMENT_METHODS,
  SUBSCRIPTION_STATUSES,
  type Biller,
  type Invoice,
  type PaymentMethod,
  type PlanInterval,
  type SubscriptionStatus
} from '../api/types';

export const INVOICE_FACETS = ['status', 'source'] as const;
export const SUBSCRIPTION_FACETS = ['status', 'biller'] as const;

const INVOICE_STATUS = {
  UNPAID: { label: 'Unpaid', icon: 'circleDashed', tone: 'warning' },
  OVERDUE: { label: 'Overdue', icon: 'alertCircle', tone: 'destructive' },
  PAID: { label: 'Paid', icon: 'circleCheck', tone: 'success' },
  CANCELLED: { label: 'Cancelled', icon: 'circleX', tone: 'neutral' }
} as const satisfies Record<string, StatusStyle>;

export const invoiceStatus = ({ status, isOverdue }: Pick<Invoice, 'status' | 'isOverdue'>) =>
  INVOICE_STATUS[isOverdue ? 'OVERDUE' : status];

export const INVOICE_STATUS_OPTIONS = (['OVERDUE', ...INVOICE_STATUSES] as const).map((value) => ({
  value,
  label: INVOICE_STATUS[value].label
}));

export const SOURCE_LABELS: Record<Invoice['source'] | 'READER_REQUEST', string> = {
  MANUAL: 'Dashboard user',
  READER_REQUEST: 'Reader request',
  SUBSCRIPTION: 'Subscription, automatically'
};
export const SOURCE_OPTIONS = (['SUBSCRIPTION', 'MANUAL', 'READER_REQUEST'] as const).map(
  (value) => ({
    value,
    label: SOURCE_LABELS[value]
  })
);

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  ONLINE: 'Paid in the app',
  BANK_TRANSFER: 'Bank transfer',
  CASH: 'Cash',
  CARD: 'Card',
  OTHER: 'Something else'
};
export const PAYMENT_METHOD_OPTIONS = MANUAL_PAYMENT_METHODS.map((value) => ({
  value,
  label: PAYMENT_METHOD_LABELS[value]
}));

export const INTERVAL_LABELS: Record<PlanInterval, string> = {
  MONTH: 'per month',
  YEAR: 'per year'
};
export const INTERVAL_OPTIONS = [
  { value: 'MONTH', label: 'Every month' },
  { value: 'YEAR', label: 'Every year' }
] satisfies { value: PlanInterval; label: string }[];

export const BILLER_LABELS: Record<Biller, string> = {
  DIRECT: 'Invoice from us',
  STORE: 'App store'
};
export const BILLER_OPTIONS = BILLERS.map((value) => ({ value, label: BILLER_LABELS[value] }));

export const SUBSCRIPTION_STATUS: Record<SubscriptionStatus, StatusStyle> = {
  ACTIVE: { label: 'Active', icon: 'circleCheck', tone: 'success' },
  SCHEDULED: { label: 'Scheduled', icon: 'calendar', tone: 'neutral' },
  ENDING: { label: 'Cancelled, still running', icon: 'clock', tone: 'warning' },
  ENDED: { label: 'Ended', icon: 'circleX', tone: 'neutral' }
};
export const SUBSCRIPTION_STATUS_OPTIONS = SUBSCRIPTION_STATUSES.map((value) => ({
  value,
  label: SUBSCRIPTION_STATUS[value].label
}));

export const CHANNEL_OPTIONS = CHANNELS.map((value) => ({ value, label: CHANNEL_LABELS[value] }));
