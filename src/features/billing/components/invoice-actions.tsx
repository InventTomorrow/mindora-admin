'use client';

import { recordPayment } from '../api/service';
import { useStaffVerification } from '@/features/auth/components/use-staff-verification';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { MutationError } from '@/components/forms/mutation-error';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { userQueries } from '@/features/users/api/queries';
import { fromCalendarDate, today } from '@/lib/calendar-date';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { formatMoney } from '@/lib/money';
import { invoiceMutations, invoiceQueries, planQueries, subscriptionQueries } from '../api/queries';
import type { Invoice } from '../api/types';
import { PAYMENT_METHOD_OPTIONS } from '../constants/options';
import { cancelInvoiceSchema, paymentFormSchema, type PaymentFormValues } from '../schemas/billing';
import { describeDelivery } from '../utils/describe-delivery';
import { DownloadInvoice } from './download-invoice';
import { InvoiceMenu } from './invoice-menu';

type OpenDialog = 'payment' | 'send' | 'cancel' | null;

/** What users can do with an invoice. Once it's paid, only downloading it is left. */
export function InvoiceActions({ invoice }: { invoice: Invoice }) {
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const close = () => setDialog(null);
  const onOpenChange = (open: boolean) => !open && close();

  return (
    <>
      <DownloadInvoice invoice={invoice} />
      {invoice.status === 'UNPAID' && (
        <>
          <Button variant='outline' onClick={() => setDialog('send')}>
            <Icons.send /> {invoice.deliveries.length ? 'Send a reminder' : 'Send'}
          </Button>
          <Button onClick={() => setDialog('payment')}>
            <Icons.check /> Mark as paid
          </Button>
        </>
      )}
      <InvoiceMenu invoice={invoice} onCancel={() => setDialog('cancel')} />
      <Dialog open={dialog === 'payment'} onOpenChange={onOpenChange}>
        <DialogContent>
          <PaymentForm invoice={invoice} onDone={close} />
        </DialogContent>
      </Dialog>
      <Dialog open={dialog === 'send'} onOpenChange={onOpenChange}>
        <DialogContent>
          <SendForm invoice={invoice} onDone={close} />
        </DialogContent>
      </Dialog>
      <Dialog open={dialog === 'cancel'} onOpenChange={onOpenChange}>
        <DialogContent>
          <CancelForm invoice={invoice} onDone={close} />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Each action answers with the whole invoice, and may change what its user owes. */
function useInvoiceCallbacks(onDone: () => void, message: (invoice: Invoice) => string) {
  const queryClient = useQueryClient();
  return {
    onSuccess: (saved: Invoice) => {
      queryClient.setQueryData(invoiceQueries.detail(saved.id).queryKey, saved);
      toast.success(message(saved));
      onDone();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: invoiceQueries.all() });
      void queryClient.invalidateQueries({ queryKey: userQueries.all() });
      void queryClient.invalidateQueries({ queryKey: subscriptionQueries.all() });
      void queryClient.invalidateQueries({ queryKey: planQueries.all() });
    }
  };
}

function DialogForm({
  title,
  description,
  error,
  submit,
  onSubmit,
  children
}: {
  title: string;
  description: string;
  error: Error | null;
  submit: ReactNode;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <form
      noValidate
      className='flex flex-col gap-5'
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <MutationError error={error} fallback='That didn’t work. Try again.' />
      <FieldGroup>{children}</FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button type='button' variant='outline' />}>Back</DialogClose>
        {submit}
      </DialogFooter>
    </form>
  );
}

function PaymentForm({ invoice, onDone }: { invoice: Invoice; onDone: () => void }) {
  const { verify, confirmation } = useStaffVerification();
  const mutation = useMutation({
    mutationFn: (input: Parameters<typeof recordPayment>[0]) => verify(() => recordPayment(input)),
    ...useInvoiceCallbacks(onDone, ({ number }) => `${number} marked as paid`)
  });
  const defaultValues: PaymentFormValues = {
    method: 'BANK_TRANSFER',
    paidOn: fromCalendarDate(today()),
    reference: ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: paymentFormSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation
        .mutateAsync({ ...paymentFormSchema.parse(value), id: invoice.id })
        .catch(() => undefined)
  });

  return (
    <DialogForm
      title={`Mark ${invoice.number} as paid`}
      description={`For payments that didn’t go through the app. You’re confirming you received ${formatMoney(invoice.total, invoice.currency)}. This can’t be undone.${invoice.planInterval ? ' The plan will give this user access for the invoiced period.' : ''}`}
      error={mutation.error}
      onSubmit={() => void form.handleSubmit()}
      submit={
        <form.AppForm>
          <form.SubmitButton loadingLabel='Saving'>Mark as paid</form.SubmitButton>
        </form.AppForm>
      }
    >
      <form.AppField
        name='method'
        children={(field) => (
          <field.SelectField label='How they paid' required options={PAYMENT_METHOD_OPTIONS} />
        )}
      />
      <form.AppField
        name='paidOn'
        children={(field) => (
          <field.DatePickerField
            label='Paid on'
            required
            disabledDates={(date) => date > new Date()}
          />
        )}
      />
      <form.AppField
        name='reference'
        children={(field) => (
          <field.TextField
            label='Reference'
            placeholder='e.g. TXN-02486'
            autoComplete='off'
            description='Optional. The number on the bank statement or receipt.'
          />
        )}
      />
      {confirmation}
    </DialogForm>
  );
}

function SendForm({ invoice, onDone }: { invoice: Invoice; onDone: () => void }) {
  const mutation = useMutation({
    ...invoiceMutations.send(),
    ...useInvoiceCallbacks(onDone, describeDelivery)
  });
  const isFirst = invoice.deliveries.length === 0;

  return (
    <DialogForm
      title={isFirst ? `Send ${invoice.number}` : `Send a reminder for ${invoice.number}`}
      description={`${invoice.user.name} receives the amount and due date through the configured delivery channels.`}
      error={mutation.error}
      onSubmit={() => mutation.mutate({ id: invoice.id })}
      submit={
        <Button type='submit' disabled={mutation.isPending}>
          {isFirst ? 'Send invoice' : 'Send reminder'}
        </Button>
      }
    >
      <Link href='/dashboard/settings' className='text-sm underline underline-offset-4'>
        View invoice delivery settings
      </Link>
    </DialogForm>
  );
}

function CancelForm({ invoice, onDone }: { invoice: Invoice; onDone: () => void }) {
  const mutation = useMutation({
    ...invoiceMutations.cancel(),
    ...useInvoiceCallbacks(onDone, ({ number }) => `${number} cancelled`)
  });
  const form = useAppForm({
    defaultValues: { reason: '' },
    validators: { onSubmit: cancelInvoiceSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation.mutateAsync({ ...value, id: invoice.id }).catch(() => undefined)
  });

  return (
    <DialogForm
      title={`Cancel ${invoice.number}?`}
      description={`${invoice.user.name} no longer owes this amount. The invoice stays on record and can’t be reopened.`}
      error={mutation.error}
      onSubmit={() => void form.handleSubmit()}
      submit={
        <form.AppForm>
          <form.SubmitButton variant='destructive' loadingLabel='Cancelling'>
            Cancel invoice
          </form.SubmitButton>
        </form.AppForm>
      }
    >
      <form.AppField
        name='reason'
        children={(field) => (
          <field.TextareaField
            label='Reason'
            placeholder='Why are you voiding this invoice?'
            required
            description='Only dashboard users can see it.'
            rows={3}
          />
        )}
      />
    </DialogForm>
  );
}
