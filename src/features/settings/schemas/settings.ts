import * as z from 'zod';
import { notifyChoiceSchema } from '@/lib/channels';
import { CURRENCIES } from '@/lib/money';

export const settingsSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, 'Enter the name customers know you by')
    .max(100, 'Use 100 characters or fewer'),
  billingEmail: z.email('Enter an email address').max(254),
  businessAddress: z
    .string()
    .trim()
    .max(300, 'Use 300 characters or fewer')
    .nullable()
    .transform((value) => value || null),
  currency: z.enum(CURRENCIES),
  paymentInstructions: z.string().trim().max(1000).nullable().optional(),
  paymentTermsDays: z
    .number('Enter a number of days')
    .int('Use whole days')
    .min(0, 'Use 0 or more')
    .max(90, 'Use 90 or fewer'),
  invoiceNotify: notifyChoiceSchema.default({ mode: 'PREFERENCES', channels: [] }),
  /** For invoices made automatically when a subscription period ends. */
  automaticNotify: notifyChoiceSchema
});

export type SettingsFormValues = z.input<typeof settingsSchema>;
export type Settings = z.output<typeof settingsSchema>;
