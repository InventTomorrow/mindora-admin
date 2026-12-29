'use client';

import { useSelector } from '@tanstack/react-form';
import { useStaffVerification } from '@/features/auth/components/use-staff-verification';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { FormSection } from '@/components/forms/form-section';
import { MutationError } from '@/components/forms/mutation-error';
import { Icons } from '@/components/icons';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  leavePage,
  UnsavedChangesWarning,
  useUnsavedChanges
} from '@/components/unsaved-changes/store';
import { accountQueries } from '@/features/account/api/queries';
import { settingsQueries } from '@/features/settings/api/queries';
import { userQueries } from '@/features/users/api/queries';
import { UserPicker } from '@/features/users/components/user-picker';
import { addDays, fromCalendarDate, toCalendarDate, today } from '@/lib/calendar-date';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import {
  CURRENCY_OPTIONS,
  formatMoney,
  parseMoney,
  toAmountText,
  type Currency
} from '@/lib/money';
import { invoiceQueries, planQueries, subscriptionQueries } from '../api/queries';
import { createInvoice, updateInvoice } from '../api/service';
import type { Invoice } from '../api/types';
import { PAYMENT_METHOD_OPTIONS } from '../constants/options';
import {
  invoiceEditFormSchema,
  invoiceFormSchema,
  toInvoiceInput,
  type InvoiceFormValues,
  type InvoiceUser
} from '../schemas/billing';
import { describeDelivery } from '../utils/describe-delivery';
import { offeredIn, planPriceIn } from '../utils/plan-price';
import { planPeriodEnd } from '../utils/plan-period';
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
export function InvoiceForm({
  user,
  invoice,
  onClose
}: {
  user: InvoiceUser | null;
  invoice?: Invoice;
  onClose?: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: settings } = useSuspenseQuery(settingsQueries.current());
  const { data: plans } = useSuspenseQuery(planQueries.list());
  const { data: preferences } = useSuspenseQuery(accountQueries.preferences());
  const defaultCurrency = preferences.currency ?? settings.currency;
  const startCurrency = invoice?.currency ?? user?.preferredCurrency ?? defaultCurrency;

  const offered = (code: Currency) => offeredIn(plans, code, invoice?.plan?.id);

  const { verify, confirmation } = useStaffVerification();
  const mutation = useMutation({
    mutationFn: (values: InvoiceFormValues) => {
      const { userId, payment, ...input } = toInvoiceInput(values);
      return invoice
        ? updateInvoice({ ...input, id: invoice.id })
        : verify(() => createInvoice({ ...input, userId, payment }));
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(invoiceQueries.detail(saved.id).queryKey, saved);
      useUnsavedChanges.setState({ isDirty: false });
      toast.success(
        invoice
          ? `${saved.number} saved`
          : `${saved.number} created${saved.status === 'PAID' ? ' and marked as paid' : ''}. ${describeDelivery(saved)}`
      );
      onClose?.();
      router.push(`/dashboard/invoices/${saved.id}`);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: invoiceQueries.all() });
      void queryClient.invalidateQueries({ queryKey: userQueries.all() });
      void queryClient.invalidateQueries({ queryKey: subscriptionQueries.all() });
      void queryClient.invalidateQueries({ queryKey: planQueries.all() });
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
    markPaid: false,
    paymentMethod: 'OTHER'
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: invoice ? invoiceEditFormSchema : invoiceFormSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => mutation.mutateAsync(value).catch(() => undefined)
  });

  const currency = useSelector(form.store, (state) => state.values.currency);
  const plansOnOffer = offered(currency);
  const isPaid = useSelector(form.store, (state) => state.values.markPaid);
  const defaultDueOn = fromCalendarDate(addDays(today(), settings.paymentTermsDays));

  function updateDueOn(chosen: Charges['plan']) {
    if (!chosen) {
      form.setFieldValue('dueOn', defaultDueOn);
      return;
    }
    const product = plans.find((plan) => plan.id === chosen.id);
    const interval =
      chosen.id === invoice?.plan?.id
        ? (invoice.planInterval ?? product?.interval)
        : product?.interval;
    if (
      !interval ||
      !chosen.startsOn ||
      !Number.isInteger(chosen.quantity) ||
      chosen.quantity < 1 ||
      chosen.quantity > 999
    )
      return;
    form.setFieldValue(
      'dueOn',
      fromCalendarDate(planPeriodEnd(toCalendarDate(chosen.startsOn), interval, chosen.quantity))
    );
  }

  const currencyField = (
    <form.AppField
      name='currency'
      listeners={{
        onChange: ({ value, fieldApi }) => {
          const { plan } = fieldApi.form.state.values.charges;
          if (!plan) return;
          const priced = offered(value).find((item) => item.id === plan.id);
          fieldApi.form.setFieldValue(
            'charges.plan',
            priced ? { ...plan, price: toAmountText(priced.price) } : null,
            { dontRunListeners: true }
          );
          if (!priced) updateDueOn(null);
        }
      }}
      children={(field) => (
        <field.SelectField
          label='Currency'
          icon={Icons.coins}
          required
          options={CURRENCY_OPTIONS}
        />
      )}
    />
  );

  return (
    <form
      noValidate
      className={onClose ? 'flex min-h-0 flex-1 flex-col' : 'flex max-w-3xl flex-col'}
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <div className={onClose ? 'min-h-0 flex-1 overflow-y-auto' : undefined}>
        <div
          className={
            onClose
              ? 'mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-5 sm:px-6'
              : 'flex flex-col gap-6'
          }
        >
          {!invoice && (
            <FormSection title='Bill to'>
              <div className='grid items-start gap-4 sm:grid-cols-2'>
                <form.AppField
                  name='user'
                  listeners={{
                    onChange: ({ value, fieldApi }) => {
                      const { charges, currency: currentCurrency } = fieldApi.form.state.values;
                      const nextCurrency = value?.preferredCurrency ?? defaultCurrency;
                      const plan = plans.find((item) => item.id === charges.plan?.id);
                      if (
                        nextCurrency !== currentCurrency &&
                        charges.lines.every(({ price }) => !price.trim()) &&
                        (!plan || planPriceIn(plan, nextCurrency))
                      ) {
                        fieldApi.form.setFieldValue('currency', nextCurrency);
                      }
                    }
                  }}
                  children={() => <UserPicker label='User' />}
                />
                {currencyField}
              </div>
            </FormSection>
          )}

          <FormSection title='Plan and billing dates'>
            {invoice && currencyField}
            <InvoicePlanFields
              form={form}
              fields='charges'
              plans={plansOnOffer}
              currency={currency}
              onPlanChange={updateDueOn}
              invoicePlanInterval={invoice?.planInterval ?? undefined}
              invoicePlanId={invoice?.plan?.id}
            />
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
          </FormSection>
          <FormSection title='Invoice items'>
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
                                  icon={Icons.post}
                                  label='Description (optional)'
                                  placeholder='e.g. Setup fee'
                                  autoComplete='off'
                                />
                              )}
                            />
                          </div>
                          <form.AppField
                            name={`charges.lines[${i}].quantity`}
                            children={(field) => (
                              <field.TextField
                                icon={Icons.listNumbers}
                                label='Quantity'
                                type='number'
                                min={1}
                                max={999}
                              />
                            )}
                          />
                          <form.AppField
                            name={`charges.lines[${i}].price`}
                            children={(field) => (
                              <field.TextField
                                label={`Price in ${currency}`}
                                icon={Icons.coins}
                                placeholder='e.g. 12.50'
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
                    <Icons.add data-icon='inline-start' /> Add an item
                  </Button>
                </div>
              )}
            </form.Field>
            <form.AppField
              name='note'
              children={(field) => (
                <field.TextareaField
                  label='Note (optional)'
                  placeholder='e.g. Thank you for your subscription.'
                  description='The user sees it on the invoice.'
                  rows={3}
                />
              )}
            />
          </FormSection>

          {!invoice && (
            <FormSection title='Payment'>
              <form.Field name='markPaid'>
                {(field) => (
                  <Field orientation='horizontal'>
                    <Checkbox
                      id='invoice-paid'
                      checked={field.state.value}
                      onCheckedChange={field.handleChange}
                      aria-describedby='invoice-paid-hint'
                    />
                    <FieldContent>
                      <FieldLabel htmlFor='invoice-paid'>Mark as paid</FieldLabel>
                      <FieldDescription id='invoice-paid-hint'>
                        Confirm you received payment. A selected plan gives the user access for the
                        invoiced period.
                      </FieldDescription>
                    </FieldContent>
                  </Field>
                )}
              </form.Field>
              {isPaid && (
                <form.AppField
                  name='paymentMethod'
                  children={(field) => (
                    <field.SelectField
                      label='Payment method'
                      icon={Icons.billing}
                      options={PAYMENT_METHOD_OPTIONS}
                    />
                  )}
                />
              )}
              <p className='text-muted-foreground text-sm'>
                Delivery follows your{' '}
                <Link href='/dashboard/settings' className='underline underline-offset-4'>
                  invoice settings
                </Link>
                .
              </p>
            </FormSection>
          )}
        </div>
      </div>
      <div className={onClose ? 'border-t px-4 py-3 sm:px-6' : 'mt-6 border-t py-4'}>
        <div className='mx-auto flex max-w-4xl flex-col gap-2'>
          <MutationError
            error={mutation.error}
            fallback={`Couldn’t ${invoice ? 'save' : 'create'} this invoice. Try again.`}
          />
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <form.Subscribe selector={(state) => totalOf(state.values.charges)}>
              {(total) => (
                <p aria-live='polite' className='flex items-baseline gap-2 font-semibold'>
                  <span className='text-muted-foreground text-sm'>Total</span>
                  <span className='text-lg tabular-nums'>{formatMoney(total, currency)}</span>
                </p>
              )}
            </form.Subscribe>
            <div className='flex flex-wrap items-center gap-2'>
              <form.Subscribe selector={(state) => !state.isDefaultValue}>
                {(isDirty) => <UnsavedChangesWarning isDirty={isDirty} />}
              </form.Subscribe>
              {onClose ? (
                <Button
                  type='button'
                  variant='outline'
                  disabled={mutation.isPending}
                  onClick={() => leavePage(onClose)}
                >
                  Cancel
                </Button>
              ) : (
                <Link
                  href={`/dashboard/invoices/${invoice?.id}`}
                  className={buttonVariants({ variant: 'outline' })}
                >
                  Cancel
                </Link>
              )}
              <form.AppForm>
                <form.SubmitButton loadingLabel={invoice ? 'Saving' : 'Creating'}>
                  {invoice ? 'Save changes' : isPaid ? 'Create paid invoice' : 'Create invoice'}
                </form.SubmitButton>
              </form.AppForm>
            </div>
          </div>
        </div>
      </div>
      {confirmation}
    </form>
  );
}
