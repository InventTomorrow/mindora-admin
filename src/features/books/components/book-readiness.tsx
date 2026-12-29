import { Icons } from '@/components/icons';
import { StatusLabel } from '@/components/status-label';
import { cn } from '@/lib/utils';
import type { ReadinessCheck } from '../api/types';
import { READINESS } from '../constants/options';

export function ReadinessSummary({ checks }: { checks: ReadinessCheck[] }) {
  const missing = checks.filter((check) => !check.ready);
  if (missing.length === 0) {
    return <StatusLabel label='Nothing missing' icon='circleCheck' tone='success' />;
  }
  return (
    <StatusLabel
      label={`Needs ${missing.map(({ key }) => READINESS[key].short).join(', ')}`}
      icon='alertCircle'
      tone='warning'
      className='whitespace-normal'
    />
  );
}

export function ReadinessChecklist({ checks }: { checks: ReadinessCheck[] }) {
  return (
    <ul className='flex flex-col gap-2.5 text-sm'>
      {checks.map(({ key, ready }) => {
        const Icon = ready ? Icons.circleCheck : Icons.circleDashed;
        return (
          <li key={key} className='flex items-start gap-2'>
            <Icon
              aria-hidden='true'
              className={cn('mt-0.5 size-4 shrink-0', ready ? 'text-success' : 'text-warning')}
            />
            <div>
              <span className={ready ? 'text-muted-foreground' : 'font-medium'}>
                <span className='sr-only'>{ready ? 'Done: ' : 'To do: '}</span>
                {ready ? READINESS[key].done : READINESS[key].missing}
              </span>
              {key === 'RIGHTS' && !ready && (
                <p className='mt-1 text-muted-foreground'>
                  A Super Admin can confirm permission in the Publish dialog.
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
