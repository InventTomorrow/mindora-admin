import { addDays, addMonths, formatDay, toCalendarDate } from '@/lib/calendar-date';
import type { Invoice, PlanInterval } from '../api/types';

type Period = NonNullable<Invoice['period']>;

/** `end` is the day the next period starts, so the last day covered is the one before. */
export const formatPeriod = ({ start, end }: Period) =>
  `${formatDay(start)} to ${formatDay(addDays(end, -1))}`;

export function describePeriod(startsOn: Date | undefined, interval: PlanInterval) {
  if (!startsOn) return undefined;
  const start = toCalendarDate(startsOn);
  return `Covers ${formatPeriod({ start, end: addMonths(start, interval === 'YEAR' ? 12 : 1) })}.`;
}
