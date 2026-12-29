import { addDays, formatDay } from '@/lib/calendar-date';
import type { Subscription } from '../api/types';

/** What happens when this period is over: "Next invoice on 3 Jan 2027". */
export function describePeriodEnd({ status, biller, periodEnd, invoiceManaged }: Subscription) {
  if (!periodEnd) return 'No end date reported';
  const day = formatDay(periodEnd);
  if (status === 'ENDED') return `Ended on ${day}`;
  if (invoiceManaged) {
    const paidThrough = `Paid through ${formatDay(addDays(periodEnd, -1))}`;
    return status === 'ENDING' ? paidThrough : `${paidThrough}. Renewal invoice on ${day}.`;
  }
  if (biller === 'STORE') return status === 'ENDING' ? `Ends on ${day}` : `Renews on ${day}`;
  return status === 'ENDING' ? `Last invoice on ${day}` : `Next invoice on ${day}`;
}
