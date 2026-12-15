import { BRAND_NAME } from '@/config/brand';
import { formatDay } from '@/lib/calendar-date';
import type { Invoice } from '../api/types';

/** Printed in issue 147 of The Tatler, and long out of copyright. */
export const INVOICE_QUOTE = {
  lines: ['Reading is to the mind', 'what exercise is to the body.'],
  source: 'The Tatler, 1710'
};

export const INVOICE_THANKS = `Thank you for reading with ${BRAND_NAME}.`;
export const invoiceHelp = (number: string) =>
  `Questions about this invoice? Mention ${number} and write to`;

/** What the reader needs to do about it, next to the total. */
export function describeAmountDue({ status, payment, dueOn }: Invoice) {
  if (payment) return `Paid on ${formatDay(payment.paidOn)}`;
  return status === 'CANCELLED' ? 'Cancelled. Nothing to pay.' : `Due by ${formatDay(dueOn)}`;
}
