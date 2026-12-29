import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  cancelInvoice,
  createPlan,
  deleteInvoice,
  deletePlan,
  downloadInvoice,
  getExchangeRates,
  getInvoice,
  getInvoices,
  getPlans,
  getSubscriptions,
  recordPayment,
  sendInvoice,
  updatePlan,
  updateSubscription
} from './service';
import type { InvoiceFilters, SubscriptionFilters } from './types';

export const planQueries = {
  all: () => ['plans'] as const,
  list: () => queryOptions({ queryKey: [...planQueries.all(), 'list'] as const, queryFn: getPlans })
};

export const exchangeRateQueries = {
  current: () =>
    queryOptions({
      queryKey: ['exchange-rates'] as const,
      queryFn: getExchangeRates,
      // Published once a day
      staleTime: 60 * 60 * 1000
    })
};

export const planMutations = {
  create: () => mutationOptions({ mutationFn: createPlan }),
  update: () => mutationOptions({ mutationFn: updatePlan }),
  remove: () => mutationOptions({ mutationFn: deletePlan })
};

export const subscriptionQueries = {
  all: () => ['subscriptions'] as const,
  list: (filters: SubscriptionFilters) =>
    queryOptions({
      queryKey: [...subscriptionQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getSubscriptions(filters, signal)
    })
};

export const subscriptionMutations = {
  update: () => mutationOptions({ mutationFn: updateSubscription })
};

export const invoiceQueries = {
  all: () => ['invoices'] as const,
  list: (filters: InvoiceFilters) =>
    queryOptions({
      queryKey: [...invoiceQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getInvoices(filters, signal)
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...invoiceQueries.all(), 'detail', id] as const,
      queryFn: () => getInvoice(id),
      refetchInterval: (query) =>
        query.state.data?.deliveries.some((delivery) => delivery.status === 'QUEUED') ? 5000 : false
    })
};

export const invoiceMutations = {
  remove: () => mutationOptions({ mutationFn: deleteInvoice }),
  recordPayment: () => mutationOptions({ mutationFn: recordPayment }),
  send: () => mutationOptions({ mutationFn: sendInvoice }),
  cancel: () => mutationOptions({ mutationFn: cancelInvoice }),
  download: () => mutationOptions({ mutationFn: downloadInvoice })
};
