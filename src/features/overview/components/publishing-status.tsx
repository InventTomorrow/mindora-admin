import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Card, CardAction, CardHeader } from '@/components/ui/card';
import { BOOK_STATUSES } from '@/features/books/api/types';
import { BOOK_STATUS } from '@/features/books/constants/options';
import { cn } from '@/lib/utils';
import type { DashboardSummary } from '../api/types';

const stages = BOOK_STATUSES.filter((status) => status !== 'ARCHIVED');
const colors = {
  DRAFT: 'bg-muted-foreground',
  GENERATING: 'bg-chart-5',
  IN_REVIEW: 'bg-chart-4',
  CHANGES_REQUESTED: 'bg-chart-2',
  APPROVED: 'bg-chart-1',
  PUBLISHED: 'bg-chart-3'
};

export function PublishingStatus({ counts }: { counts: DashboardSummary['booksByStatus'] }) {
  const total = stages.reduce((sum, status) => sum + (counts[status] ?? 0), 0);
  return (
    <Card className='gap-0 pb-0'>
      <CardHeader className='border-b'>
        <h2 className='text-base font-semibold'>Books by status</h2>
        <CardAction className='text-muted-foreground text-sm tabular-nums'>
          {total.toLocaleString('en-US')} total
        </CardAction>
      </CardHeader>
      <ul className='flex flex-1 flex-col justify-evenly py-1'>
        {stages.map((status) => {
          const count = counts[status] ?? 0;
          return (
            <li key={status}>
              <Link
                href={`/dashboard/books?status=${status}`}
                className='group hover:bg-muted/60 focus-visible:ring-ring block px-4 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-inset'
              >
                <span className='flex items-center gap-2'>
                  {BOOK_STATUS[status].label}
                  <span className='ml-auto font-medium tabular-nums'>
                    {count.toLocaleString('en-US')}
                  </span>
                  <Icons.chevronRight aria-hidden='true' className='text-muted-foreground size-4' />
                </span>
                <span
                  aria-hidden='true'
                  className='bg-muted mt-2 block h-1.5 overflow-hidden rounded-full'
                >
                  <span
                    className={cn('block h-full rounded-full', colors[status])}
                    style={{ width: total ? `${(count / total) * 100}%` : 0 }}
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
