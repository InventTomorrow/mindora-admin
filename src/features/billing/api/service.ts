import { apiClient, downloadFile, toSearchParams } from '@/lib/api-client';
import type { NotifyChoice } from '@/lib/channels';
import type {
  InvoiceInput,
  InvoiceUpdateInput,
  PaymentInput,
  PlanInput,
  PlanUpdateInput,
  SubscriptionInput,
  SubscriptionUpdateInput
} from '../schemas/billing';
import type {
  ExchangeRates,
  Invoice,
  InvoiceFilters,
  InvoicesResponse,
  Plan,
  Subscription,
  SubscriptionFilters,
  SubscriptionsResponse
} from './types';

const post = <T>(path: string, input: unknown) =>
  apiClient<T>(path, { method: 'POST', body: JSON.stringify(input) });

export const getPlans = () => apiClient<Plan[]>('/admin/plans');
export const createPlan = (input: PlanInput) => post<Plan>('/admin/plans', input);
export const updatePlan = ({ id, ...input }: PlanUpdateInput & { id: string }) =>
  apiClient<Plan>(`/admin/plans/${id}`, { method: 'PATCH', body: JSON.stringify(input) });

export const deletePlan = (id: string) =>
  apiClient<void>(`/admin/plans/${id}`, { method: 'DELETE' });
export const getExchangeRates = () => apiClient<ExchangeRates>('/admin/exchange-rates');

export const getSubscriptions = (filters: SubscriptionFilters, signal?: AbortSignal) =>
  apiClient<SubscriptionsResponse>(`/admin/subscriptions?${toSearchParams(filters)}`, { signal });
export const createSubscription = (input: SubscriptionInput) =>
  post<Subscription>('/admin/subscriptions', input);
export const updateSubscription = ({ id, ...input }: SubscriptionUpdateInput & { id: string }) =>
  apiClient<Subscription>(`/admin/subscriptions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input)
  });

export const getInvoices = (filters: InvoiceFilters, signal?: AbortSignal) =>
  apiClient<InvoicesResponse>(`/admin/invoices?${toSearchParams(filters)}`, { signal });
export const getInvoice = (id: string) => apiClient<Invoice>(`/admin/invoices/${id}`);
export const createInvoice = (input: InvoiceInput) => post<Invoice>('/admin/invoices', input);
export const updateInvoice = ({ id, ...input }: InvoiceUpdateInput & { id: string }) =>
  apiClient<Invoice>(`/admin/invoices/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const deleteInvoice = (id: string) =>
  apiClient<void>(`/admin/invoices/${id}`, { method: 'DELETE' });
export const downloadInvoice = ({ id, number }: Pick<Invoice, 'id' | 'number'>) =>
  downloadFile(`/invoices/${encodeURIComponent(id)}/pdf`, `${number}.pdf`);
export const recordPayment = ({ id, ...input }: PaymentInput & { id: string }) =>
  post<Invoice>(`/admin/invoices/${id}/payment`, input);
export const sendInvoice = ({ id, ...input }: NotifyChoice & { id: string }) =>
  post<Invoice>(`/admin/invoices/${id}/notify`, input);
export const cancelInvoice = ({ id, ...input }: { id: string; reason: string }) =>
  post<Invoice>(`/admin/invoices/${id}/cancel`, input);
