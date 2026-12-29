import { Icons } from '@/components/icons';
import { Card } from '@/components/ui/card';
import type { DashboardSummary } from '../api/types';

export function LibraryMetrics({ summary }: { summary: DashboardSummary }) {
  const { ratingCount, averageRating } = summary;
  const metrics = [
    {
      label: 'Published books',
      value: summary.publishedBooks,
      detail: 'Live in the app',
      Icon: Icons.book
    },
    {
      label: 'Active readers',
      value: summary.activeUsersLast30Days,
      detail: 'Last 30 days',
      Icon: Icons.teams
    },
    {
      label: 'Completed reads',
      value: summary.completedReads,
      detail: 'All time',
      Icon: Icons.circleCheck
    },
    {
      label: 'Average rating',
      value: ratingCount ? averageRating.toFixed(1) : '—',
      detail: ratingCount
        ? `${ratingCount.toLocaleString('en-US')} ${ratingCount === 1 ? 'rating' : 'ratings'}`
        : 'No ratings yet',
      Icon: Icons.star
    }
  ];

  return (
    <Card className='py-0'>
      <dl className='bg-border grid grid-cols-2 gap-px @2xl:grid-cols-4'>
        {metrics.map(({ label, value, detail, Icon }) => (
          <div key={label} className='bg-card p-4 @md:p-5'>
            <dt className='text-muted-foreground flex items-center justify-between gap-2 text-sm font-medium'>
              {label}
              <Icon aria-hidden='true' className='hidden size-5 @md:block' />
            </dt>
            <dd className='mt-2 text-3xl font-semibold tracking-tight tabular-nums'>
              {value.toLocaleString('en-US')}
            </dd>
            <dd className='text-muted-foreground mt-1 text-xs'>{detail}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
