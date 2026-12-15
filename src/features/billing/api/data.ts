import 'server-only';
import { cache } from 'react';
import { toSearchParams } from '@/lib/api-client';
import { backendFetch } from '@/lib/server/backend';
import type {
  Invoice,
  InvoiceFilters,
  InvoicesResponse,
  Plan,
  SubscriptionFilters,
  SubscriptionsResponse
} from './types';

export const getPlans = () => backendFetch<Plan[]>('/admin/plans');

export const getSubscriptions = (filters: SubscriptionFilters) =>
  backendFetch<SubscriptionsResponse>(`/admin/subscriptions?${toSearchParams(filters)}`);

export const getInvoices = (filters: InvoiceFilters) =>
  backendFetch<InvoicesResponse>(`/admin/invoices?${toSearchParams(filters)}`);

/** Once per request: the page title and the page both need it. */
export const getInvoice = cache((id: string) =>
  backendFetch<Invoice>(`/admin/invoices/${encodeURIComponent(id)}`)
);
