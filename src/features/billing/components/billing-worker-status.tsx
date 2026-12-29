'use client';

import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

type WorkerStatus = {
  lastSuccessAt: string | null;
  created: number | null;
  backlog: number | null;
};

export function BillingWorkerStatus() {
  const worker = useQuery({
    queryKey: ['billing-worker'],
    queryFn: () => apiClient<WorkerStatus>('/admin/billing-worker'),
    refetchInterval: 60_000
  });
  if (worker.isPending)
    return (
      <p role='status' className='text-muted-foreground text-sm'>
        Checking automatic billing…
      </p>
    );
  if (worker.isError)
    return (
      <p role='status' className='text-muted-foreground text-sm'>
        Automatic billing status is unavailable.
      </p>
    );
  const { lastSuccessAt, backlog } = worker.data;
  if (!lastSuccessAt)
    return (
      <p role='status' className='text-muted-foreground text-sm'>
        Automatic billing has yet to report a successful run.
      </p>
    );
  const recent = worker.dataUpdatedAt - Date.parse(lastSuccessAt) < 5 * 60_000;
  return (
    <p role='status' className='text-muted-foreground text-sm'>
      {recent
        ? 'Automatic billing last ran '
        : 'Automatic billing may be delayed. Last successful run '}
      <time dateTime={lastSuccessAt}>{new Date(lastSuccessAt).toLocaleString()}</time>
      {backlog
        ? ` · ${backlog} subscriptions waiting to be processed`
        : ' · No subscriptions waiting to be processed'}
    </p>
  );
}
