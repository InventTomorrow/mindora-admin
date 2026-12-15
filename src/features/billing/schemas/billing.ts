import * as z from 'zod';
import { toCalendarDate, today } from '@/lib/calendar-date';
import { notifyChoiceSchema, type Channel } from '@/lib/channels';
import { CURRENCIES, parseMoney } from '@/lib/money';
import {
  MANUAL_PAYMENT_METHODS,
  PLAN_INTERVALS,
  PLAN_STATUSES,
  type RegionalPrice,
  type UserRef
} from '../api/types';

const calendarDate = z.iso.date('Choose a date');
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .nullable()
    .transform((value) => value || null);

/** Typed as "8.99", sent as 899. */
const price = z.string().transform((text, ctx) => {
  const cents = parseMoney(text);
  if (cents !== null && cents > 0) return cents;
  ctx.addIssue({ code: 'custom', message: 'Enter an amount, such as 8.99' });
  return z.NEVER;
});
const cents = z.number().int().min(1);

const pickedDate = z
  .date()
  .optional()
  .transform((date, ctx) => {
    if (date) return toCalendarDate(date);
    ctx.addIssue({ code: 'custom', message: 'Choose a date' });
    return z.NEVER;
  });

export const MAX_FEATURES = 10;
export const MAX_FEATURE_LENGTH = 80;

const planFields = {
  name: z.string().trim().min(2, 'Enter a name').max(60, 'Use 60 characters or fewer'),
  features: z
    .array(
      z.string().trim().max(MAX_FEATURE_LENGTH, `Use ${MAX_FEATURE_LENGTH} characters or fewer`)
    )
    .max(MAX_FEATURES, `Use ${MAX_FEATURES} lines or fewer`)
    // An empty row is one someone added and didn't need
    .transform((lines) => lines.filter(Boolean)),
  interval: z.enum(PLAN_INTERVALS)
};
const currency = z.enum(CURRENCIES, 'Choose a currency');

/** Empty means the plan isn't offered in that currency. */
const regionalPriceRow = z
  .object({ currency, price: z.string(), isCustom: z.boolean() })
  .transform(({ price: text, ...row }, ctx): RegionalPrice | null => {
    if (!text.trim()) return null;
    const amount = parseMoney(text);
    if (amount) return { ...row, price: amount };
    ctx.addIssue({ code: 'custom', message: 'Enter an amount, or leave it empty' });
    return z.NEVER;
  });

export const planFormSchema = z.object({
  ...planFields,
  price,
  prices: z.array(regionalPriceRow).transform((rows) => rows.filter((row) => row !== null))
});
export const planInputSchema = z.object({
  ...planFields,
  price: cents,
  prices: z
    .array(z.object({ currency, price: cents, isCustom: z.boolean() }))
    .refine((rows) => new Set(rows.map((row) => row.currency)).size === rows.length, {
      error: 'Use each currency once'
    })
});
export const planUpdateSchema = planInputSchema.extend({ status: z.enum(PLAN_STATUSES) }).partial();

export type PlanFormValues = z.input<typeof planFormSchema>;
export type PlanInput = z.output<typeof planInputSchema>;
export type PlanUpdateInput = z.output<typeof planUpdateSchema>;

const quantity = z
  .number('Enter a number')
  .int('Use a whole number')
  .min(1, 'Use at least 1')
  .max(999, 'Use 999 or fewer');
const lineFields = { description: optionalText(200), quantity };
const invoiceFields = { currency, note: optionalText(500), notify: notifyChoiceSchema };

const NOTHING_TO_CHARGE = 'Choose a plan or add an item';
const hasCharges = ({ plan, lines }: { plan: unknown; lines: unknown[] }) =>
  plan !== null || lines.length > 0;

/** Who an invoice is for, and how they like to hear about it. */
export type InvoiceUser = UserRef & { billingChannels: Channel[] };

export const invoiceFormSchema = z.object({
  ...invoiceFields,
  user: z.custom<InvoiceUser | null>().refine((user) => user != null, 'Choose a user'),
  charges: z
    .object({
      plan: z.object({ id: z.string(), quantity, price, startsOn: pickedDate }).nullable(),
      lines: z.array(z.object({ ...lineFields, price })).max(20, 'Use 20 items or fewer')
    })
    // Says so next to the plan, even while a price is still wrong
    .refine(hasCharges, { path: ['plan'], error: NOTHING_TO_CHARGE, when: () => true }),
  dueOn: pickedDate.refine((day) => day >= today(), 'Choose today or a later date')
});

const invoiceInputFields = z.object({
  ...invoiceFields,
  userId: z.string().min(1, 'Choose a user'),
  /** The server takes the name and the interval from the plan itself. */
  plan: z
    .object({ id: z.string().min(1), quantity, unitPrice: cents, startsOn: calendarDate })
    .nullable(),
  lines: z.array(z.object({ ...lineFields, unitPrice: cents })).max(20),
  dueOn: calendarDate
});
const needsCharges = { path: ['plan'], error: NOTHING_TO_CHARGE };
export const invoiceInputSchema = invoiceInputFields.refine(hasCharges, needsCharges);

/** Who it's for can't change, and telling them is a step of its own. */
export const invoiceUpdateSchema = invoiceInputFields
  .omit({ userId: true, notify: true })
  .refine(hasCharges, needsCharges);
export type InvoiceUpdateInput = z.output<typeof invoiceUpdateSchema>;

/** An invoice being edited may already be past its due date. */
export const invoiceEditFormSchema = invoiceFormSchema.extend({ dueOn: pickedDate });

export type InvoiceFormValues = z.input<typeof invoiceFormSchema>;
export type InvoiceInput = z.output<typeof invoiceInputSchema>;

/** What the form holds, as the API takes it. */
export function toInvoiceInput(values: InvoiceFormValues): InvoiceInput {
  // The form has checked its own rules by now; this only converts
  const { user, charges, ...rest } = invoiceEditFormSchema.parse(values);
  const withUnitPrice = <T extends { price: number }>({ price: unitPrice, ...line }: T) => ({
    ...line,
    unitPrice
  });
  return {
    ...rest,
    userId: user?.id ?? '',
    plan: charges.plan && withUnitPrice(charges.plan),
    lines: charges.lines.map(withUnitPrice)
  };
}

const paymentFields = { method: z.enum(MANUAL_PAYMENT_METHODS), reference: optionalText(100) };
export const paymentFormSchema = z.object({
  ...paymentFields,
  paidOn: pickedDate.refine((day) => day <= today(), 'A payment can’t be in the future')
});
export const paymentInputSchema = z.object({ ...paymentFields, paidOn: calendarDate });

export type PaymentFormValues = z.input<typeof paymentFormSchema>;
export type PaymentInput = z.output<typeof paymentInputSchema>;

export const cancelInvoiceSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, 'Say why, for the record')
    .max(300, 'Use 300 characters or fewer')
});

export const sendFormSchema = z.object({ notify: notifyChoiceSchema });
export type SendFormValues = z.input<typeof sendFormSchema>;

export const subscriptionInputSchema = z.object({
  userId: z.string().min(1, 'Choose a user'),
  planId: z.string().min(1, 'Choose a plan'),
  currency
});
export const subscriptionFormSchema = subscriptionInputSchema.omit({ userId: true }).extend({
  user: z.custom<InvoiceUser | null>().refine((user) => user != null, 'Choose a user')
});
export type SubscriptionInput = z.output<typeof subscriptionInputSchema>;
export type SubscriptionFormValues = z.input<typeof subscriptionFormSchema>;

export const subscriptionUpdateSchema = z.object({ status: z.enum(['ACTIVE', 'ENDING']) });
export type SubscriptionUpdateInput = z.output<typeof subscriptionUpdateSchema>;
