'use client';

import { useSelector } from '@tanstack/react-form';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { FormSection } from '@/components/forms/form-section';
import { MutationError } from '@/components/forms/mutation-error';
import { NotifyFields } from '@/components/forms/notify-fields';
import { Icons } from '@/components/icons';
import { Button, buttonVariants } from '@/components/ui/button';
import { UnsavedChangesWarning, useUnsavedChanges } from '@/components/unsaved-changes/store';
import { accountQueries } from '@/features/account/api/queries';
import { settingsQueries } from '@/features/settings/api/queries';
import { userQueries } from '@/features/users/api/queries';
import { UserPicker } from '@/features/users/components/user-picker';
import { addDays, fromCalendarDate, today } from '@/lib/calendar-date';
import { resolveChannels } from '@/lib/channels';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import {
  CURRENCY_OPTIONS,
  formatMoney,
  parseMoney,
  toAmountText,
  type Currency
} from '@/lib/money';
import { invoiceQueries, planQueries } from '../api/queries';
import { createInvoice, updateInvoice } from '../api/service';
import type { Invoice } from '../api/types';
import {
  invoiceEditFormSchema,
  invoiceFormSchema,
  toInvoiceInput,
  type InvoiceFormValues,
  type InvoiceUser
} from '../schemas/billing';
import { describeDelivery } from '../utils/describe-delivery';
import { offeredIn } from '../utils/plan-price';
import { InvoicePlanFields } from './invoice-plan-fields';

type Charges = InvoiceFormValues['charges'];

const BLANK_LINE: Charges['lines'][number] = { description: '', quantity: 1, price: '' };

/** Counts only what is complete enough to add up. */
const totalOf = ({ plan, lines }: Charges) =>
  [...(plan ? [plan] : []), ...lines].reduce(
    (sum, { quantity, price }) => sum + (quantity || 0) * (parseMoney(price) ?? 0),
    0
  );

/** What an invoice charges, as the form holds it. The plan's own line comes first. */
function toCharges({ plan, lines, period, issuedOn }: Invoice): Charges {
  const values = lines.map(({ description, quantity, unitPrice }) => ({
    description,
    quantity,
    price: toAmountText(unitPrice)
  }));
  const [planLine] = values;
  if (!plan || !planLine) return { plan: null, lines: values };
  const { quantity, price } = planLine;
  const startsOn = fromCalendarDate(period?.start ?? issuedOn);
  return { plan: { id: plan.id, quantity, price, startsOn }, lines: values.slice(1) };
}

/** Creates an invoice, or edits the given one. Who it's for can't change once it exists. */
export function InvoiceForm({ user, invoice }: { user: InvoiceUser | null; invoice?: Invoice }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: settings } = useSuspenseQuery(settingsQueries.current());
  const { data: plans } = useSuspenseQuery(planQueries.list());
  const { data: preferences } = useSuspenseQuery(accountQueries.preferences());
  const startCurrency = invoice?.currency ?? preferences.currency ?? settings.currency;

  const offered = (code: Currency) => offeredIn(plans, code, invoice?.plan?.id);

  const mutation = useMutation({
    mutationFn: (values: InvoiceFormValues) => {
      const { userId, notify, ...input } = toInvoiceInput(values);
      return invoice
        ? updateInvoice({ ...input, id: invoice.id })
        : createInvoice({ ...input, userId, notify });
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(invoiceQueries.detail(saved.id).queryKey, saved);
      useUnsavedChanges.setState({ isDirty: false });
      toast.success(
        invoice ? `${saved.number} saved` : `${saved.number} created. ${describeDelivery(saved)}`
      );
      router.push(`/dashboard/invoices/${saved.id}`);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: invoiceQueries.all() });
      void queryClient.invalidateQueries({ queryKey: userQueries.all() });
    }
  });

  const defaultValues: InvoiceFormValues = {
    user,
    currency: startCurrency,
    charges: invoice
      ? toCharges(invoice)
      : { plan: null, lines: offered(startCurrency).length > 0 ? [] : [BLANK_LINE] },
    dueOn: fromCalendarDate(invoice?.dueOn ?? addDays(today(), settings.paymentTermsDays)),
    note: invoice?.note ?? '',
    notify: { mode: 'PREFERENCES', channels: [] }
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: invoice ? invoiceEditFormSchema : invoiceFormSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => mutation.mutateAsync(value).catch(() => undefined)
  });

  const currency = useSelector(form.store, (state) => state.values.currency);
  const plansOnOffer = offered(currency);

  return (
    <form
      noValidate
      className='flex max-w-3xl flex-col gap-8'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FormSection title={invoice ? 'When it’s due' : 'Who it’s for'}>
        <div className='grid gap-5 sm:grid-cols-2'>
          {!invoice && <form.AppField name='user' children={() => <UserPicker label='User' />} />}
          <form.AppField
            name='dueOn'
            children={(field) => (
              <field.DatePickerField
                label='Due date'
                required
                disabledDates={(date) => date < fromCalendarDate(invoice?.issuedOn ?? today())}
              />
            )}
          />
        </div>
      </FormSection>

      <FormSection title='What it’s for'>
        <form.AppField
          name='currency'
          listeners={{
            // The chosen plan has its own price in each currency
            onChange: ({ value, fieldApi }) => {
              const { plan } = fieldApi.form.state.values.charges;
              if (!plan) return;
              const priced = offered(value).find((p) => p.id === plan.id);
              fieldApi.form.setFieldValue(
                'charges.plan',
                priced ? { ...plan, price: toAmountText(priced.price) } : null
              );
            }
          }}
          children={(field) => (
            <field.SelectField label='Currency' required options={CURRENCY_OPTIONS} />
          )}
        />
        {plansOnOffer.length > 0 && (
          <InvoicePlanFields
            form={form}
            fields='charges'
            plans={plansOnOffer}
            currency={currency}
          />
        )}
        <form.Field name='charges.lines' mode='array'>
          {(lines) => (
            <div className='flex flex-col gap-4'>
              {lines.state.value.length > 0 && (
                <ul className='flex flex-col gap-6 sm:gap-4'>
                  {lines.state.value.map((_, i) => (
                    <li
                      // Lines have no ID, and every input is controlled
                      // oxlint-disable-next-line react/no-array-index-key
                      key={i}
                      aria-label={`Item ${i + 1}`}
                      className='grid grid-cols-[5rem_minmax(0,1fr)_2.25rem] items-start gap-3 sm:grid-cols-[minmax(0,1fr)_5.5rem_9rem_2.25rem]'
                    >
                      <div className='col-span-3 sm:col-span-1'>
                        <form.AppField
                          name={`charges.lines[${i}].description`}
                          children={(field) => (
                            <field.TextField
                              label='Description (optional)'
                              placeholder='Other charge'
                              autoComplete='off'
                            />
                          )}
                        />
                      </div>
                      <form.AppField
                        name={`charges.lines[${i}].quantity`}
                        children={(field) => (
                          <field.TextField label='Quantity' type='number' min={1} max={999} />
                        )}
                      />
                      <form.AppField
                        name={`charges.lines[${i}].price`}
                        children={(field) => (
                          <field.TextField
                            label={`Price in ${currency}`}
                            required
                            inputMode='decimal'
                            autoComplete='off'
                          />
                        )}
                      />
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        // Lines up with the inputs, below their labels
                        className='mt-7'
                        aria-label={`Remove item ${i + 1}`}
                        onClick={() => lines.removeValue(i)}
                      >
                        <Icons.trash />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <Button
                type='button'
                variant='outline'
                className='self-start'
                onClick={() => lines.pushValue(BLANK_LINE)}
              >
                <Icons.add /> Add an item
              </Button>
            </div>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => totalOf(state.values.charges)}>
          {(total) => (
            <p
              aria-live='polite'
              className='flex items-baseline justify-between gap-4 border-t pt-4 font-semibold'
            >
              <span>Total</span>
              <span className='text-xl tabular-nums'>{formatMoney(total, currency)}</span>
            </p>
          )}
        </form.Subscribe>
        <form.AppField
          name='note'
          children={(field) => (
            <field.TextareaField
              label='Note (optional)'
              description='The user sees it on the invoice.'
              rows={3}
            />
          )}
        />
      </FormSection>

      {!invoice && (
        <FormSection title='Telling them'>
          <form.Subscribe selector={(state) => state.values.user?.billingChannels}>
            {(preferred) => (
              <NotifyFields
                form={form}
                fields='notify'
                label='How should they hear about it?'
                allowNone
                preferred={preferred}
              />
            )}
          </form.Subscribe>
        </FormSection>
      )}

      <MutationError
        error={mutation.error}
        fallback={`Couldn’t ${invoice ? 'save' : 'create'} this invoice. Try again.`}
      />

      <div className='flex flex-wrap items-center gap-2 border-t pt-6'>
        <form.Subscribe selector={(state) => !state.isDefaultValue}>
          {(isDirty) => <UnsavedChangesWarning isDirty={isDirty} />}
        </form.Subscribe>
        <form.Subscribe
          selector={({ values: { user: chosen, notify } }) =>
            resolveChannels(notify, chosen?.billingChannels ?? []).length > 0 ||
            (!chosen && notify.mode !== 'NONE')
          }
        >
          {(willSend) => (
            <form.AppForm>
              <form.SubmitButton loadingLabel={invoice ? 'Saving' : 'Creating'}>
                {invoice ? 'Save changes' : willSend ? 'Create and send' : 'Create without sending'}
              </form.SubmitButton>
            </form.AppForm>
          )}
        </form.Subscribe>
        <Link
          href={invoice ? `/dashboard/invoices/${invoice.id}` : '/dashboard/invoices'}
          className={buttonVariants({ variant: 'outline' })}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
