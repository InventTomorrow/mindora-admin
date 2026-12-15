import { StatusLabel } from '@/components/status-label';
import { formatMoney } from '@/lib/money';
import type { User } from '../api/types';

export function Owes({ user }: { user: Pick<User, 'owes' | 'hasOverdue'> }) {
  if (user.owes.length === 0) return <span className='text-muted-foreground'>Nothing</span>;
  return (
    <span className='flex flex-wrap items-center gap-x-3'>
      <span className='tabular-nums'>
        {user.owes.map(({ currency, total }) => formatMoney(total, currency)).join(' and ')}
      </span>
      {user.hasOverdue && <StatusLabel label='Overdue' icon='alertCircle' tone='destructive' />}
    </span>
  );
}
