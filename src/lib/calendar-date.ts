/** A day without a time, as `2026-12-31`. Due dates must not shift with the reader's time zone. */
export type CalendarDate = string;

const pad = (value: number) => String(value).padStart(2, '0');

/** The day a person picked in a calendar, in their own time zone. */
export const toCalendarDate = (date: Date): CalendarDate =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** For a calendar field: local midnight on that day. */
export function fromCalendarDate(value: CalendarDate) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export const today = () => toCalendarDate(new Date());

export function addDays(value: CalendarDate, days: number): CalendarDate {
  const date = fromCalendarDate(value);
  date.setDate(date.getDate() + days);
  return toCalendarDate(date);
}

/** Moves by whole months. 31 January plus one month is the last day of February. */
export function addMonths(value: CalendarDate, months: number): CalendarDate {
  const [year, month, day] = value.split('-').map(Number);
  const lastDay = new Date(year, month - 1 + months + 1, 0).getDate();
  return toCalendarDate(new Date(year, month - 1 + months, Math.min(day, lastDay)));
}

export const formatDay = (value: CalendarDate) =>
  new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    fromCalendarDate(value)
  );
