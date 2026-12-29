'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { MutationError } from '@/components/forms/mutation-error';
import { NotifyFields } from '@/components/forms/notify-fields';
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
import type { Channel } from '@/lib/channels';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { formatMoney } from '@/lib/money';
import { invoiceMutations, invoiceQueries } from '../api/queries';
import type { Invoice } from '../api/types';
import { PAYMENT_METHOD_OPTIONS } from '../constants/options';
import {
  cancelInvoiceSchema,
  paymentFormSchema,
  sendFormSchema,
  type PaymentFormValues,
  type SendFormValues
} from '../schemas/billing';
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
          <SendDialog invoice={invoice} onDone={close} />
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

/** Waits for how the user wants to hear about billing, so the form can say what will be sent. */
function SendDialog({ invoice, onDone }: { invoice: Invoice; onDone: () => void }) {
  const { data: user, isError } = useQuery(userQueries.detail(invoice.user.id));
  if (user) return <SendForm invoice={invoice} preferred={user.billingChannels} onDone={onDone} />;
  return (
    <DialogHeader>
      <DialogTitle>Send {invoice.number}</DialogTitle>
      <DialogDescription role='status'>
        {isError ? 'Couldn’t load this user’s preferences. Close this and try again.' : 'Loading'}
      </DialogDescription>
    </DialogHeader>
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
  const mutation = useMutation({
    ...invoiceMutations.recordPayment(),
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
      description={`For payments that didn’t go through the app. You’re confirming you received ${formatMoney(invoice.total, invoice.currency)}. This can’t be undone.`}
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
            autoComplete='off'
            description='Optional. The number on the bank statement or receipt.'
          />
        )}
      />
    </DialogForm>
  );
}

function SendForm({
  invoice,
  preferred,
  onDone
}: {
  invoice: Invoice;
  preferred: Channel[];
  onDone: () => void;
}) {
  const mutation = useMutation({
    ...invoiceMutations.send(),
    ...useInvoiceCallbacks(onDone, describeDelivery)
  });
  const isSilent = preferred.length === 0;
  const defaultValues: SendFormValues = {
    notify: { mode: isSilent ? 'CHANNELS' : 'PREFERENCES', channels: [] }
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: sendFormSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation.mutateAsync({ ...value.notify, id: invoice.id }).catch(() => undefined)
  });
  const isFirst = invoice.deliveries.length === 0;

  return (
    <DialogForm
      title={isFirst ? `Send ${invoice.number}` : `Send a reminder for ${invoice.number}`}
      description={`${invoice.user.name} gets the amount, the due date and how to pay.`}
      error={mutation.error}
      onSubmit={() => void form.handleSubmit()}
      submit={
        <form.Subscribe selector={(s) => isSilent && s.values.notify.mode === 'PREFERENCES'}>
          {(wouldSendNothing) => (
            <form.AppForm>
              <form.SubmitButton loadingLabel='Sending' disabled={wouldSendNothing}>
                {isFirst ? 'Send invoice' : 'Send reminder'}
              </form.SubmitButton>
            </form.AppForm>
          )}
        </form.Subscribe>
      }
    >
      <NotifyFields
        form={form}
        fields='notify'
        label='How to send it'
        allowNone={false}
        preferred={preferred}
      />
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
            required
            description='Only dashboard users can see it.'
            rows={3}
          />
        )}
      />
    </DialogForm>
  );
}
