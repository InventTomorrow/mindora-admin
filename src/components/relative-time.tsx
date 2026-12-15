import { formatDistanceToNowStrict } from 'date-fns';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const toLabel = (value: string) =>
  Date.now() - Date.parse(value) < 60_000
    ? 'just now'
    : formatDistanceToNowStrict(value, { addSuffix: true });

/** "3 hours ago", with the exact time on hover. */
export function RelativeTime({ value, className }: { value: string; className?: string }) {
  return (
    <time
      dateTime={value}
      title={formatDate(value, { month: 'short', hour: 'numeric', minute: '2-digit' })}
      className={cn('whitespace-nowrap', className)}
      // Server and browser clocks and time zones differ slightly
      suppressHydrationWarning
    >
      {toLabel(value)}
    </time>
  );
}
