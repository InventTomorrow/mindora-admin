'use client';

import { useSelector } from '@tanstack/react-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { MutationError } from '@/components/forms/mutation-error';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { settingsQueries } from '@/features/settings/api/queries';
import { userQueries } from '@/features/users/api/queries';
import { UserPicker } from '@/features/users/components/user-picker';
import { formatDay } from '@/lib/calendar-date';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { CURRENCY_OPTIONS, formatMoney, type Currency } from '@/lib/money';
import { planQueries, subscriptionMutations, subscriptionQueries } from '../api/queries';
import type { Plan } from '../api/types';
import { INTERVAL_LABELS } from '../constants/options';
import {
  subscriptionFormSchema,
  type InvoiceUser,
  type SubscriptionFormValues
} from '../schemas/billing';
import { offeredIn } from '../utils/plan-price';

/** Puts someone on a plan that we bill by invoice. */
export function StartSubscription({
  user = null,
  variant = 'default'
}: {
  user?: InvoiceUser | null;
  variant?: 'default' | 'outline';
}) {
  const [open, setOpen] = useState(false);
  const plans = useQuery({ ...planQueries.list(), enabled: open });
  const settings = useQuery({ ...settingsQueries.current(), enabled: open });
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant={variant} />}>
        <Icons.add /> Start a subscription
      </SheetTrigger>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-md'>
        {plans.data && settings.data ? (
          <SubscriptionForm
            user={user}
            plans={plans.data}
            currency={settings.data.currency}
            onDone={() => setOpen(false)}
          />
        ) : (
          <SheetHeader>
            <SheetTitle>Start a subscription</SheetTitle>
            <SheetDescription role='status'>
              {plans.isError || settings.isError
                ? 'Couldn’t load the plans. Close this and try again.'
                : 'Loading plans'}
            </SheetDescription>
          </SheetHeader>
        )}
      </SheetContent>
    </Sheet>
  );
}

function SubscriptionForm({
  user,
  plans,
  currency: startCurrency,
  onDone
}: {
  user: InvoiceUser | null;
  plans: Plan[];
  currency: Currency;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    ...subscriptionMutations.create(),
    onSuccess: (saved) => {
      toast.success(
        saved.periodEnd
          ? `${saved.user.name} is on ${saved.plan.name}. First invoice on ${formatDay(saved.periodEnd)}.`
          : `${saved.user.name} is on ${saved.plan.name}.`
      );
      onDone();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: subscriptionQueries.all() });
      void queryClient.invalidateQueries({ queryKey: userQueries.all() });
      void queryClient.invalidateQueries({ queryKey: planQueries.all() });
    }
  });
  const defaultValues: SubscriptionFormValues = { user, planId: '', currency: startCurrency };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: subscriptionFormSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value: { user: chosen, planId, currency } }) =>
      mutation.mutateAsync({ userId: chosen?.id ?? '', planId, currency }).catch(() => undefined)
  });
  const currency = useSelector(form.store, (state) => state.values.currency);
  const options = offeredIn(plans, currency).map((plan) => ({
    value: plan.id,
    label: `${plan.name}, ${formatMoney(plan.price, currency)} ${INTERVAL_LABELS[plan.interval]}`
  }));

  return (
    <form
      noValidate
      className='flex h-full min-h-0 flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <SheetHeader>
        <SheetTitle>Start a subscription</SheetTitle>
        <SheetDescription>
          It starts today and renews by itself. We send an invoice at the end of each period.
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className='min-h-0 flex-1 overflow-y-auto p-4'>
        <MutationError
          error={mutation.error}
          fallback='Couldn’t start this subscription. Try again.'
        />
        <form.AppField name='user' children={() => <UserPicker label='User' />} />
        <form.AppField
          name='currency'
          listeners={{
            onChange: ({ value, fieldApi }) => {
              const { planId } = fieldApi.form.state.values;
              // A plan can be missing in the new currency
              if (planId && !offeredIn(plans, value).some((plan) => plan.id === planId)) {
                fieldApi.form.setFieldValue('planId', '');
              }
            }
          }}
          children={(field) => (
            <field.SelectField label='Currency' required options={CURRENCY_OPTIONS} />
          )}
        />
        <form.AppField
          name='planId'
          children={(field) => (
            <field.SelectField
              label='Plan'
              required
              placeholder={options.length ? 'Choose a plan' : `No plans in ${currency}`}
              options={options}
              description='They keep this price, even if the plan’s price changes later.'
            />
          )}
        />
      </FieldGroup>
      <SheetFooter className='flex-row justify-end border-t'>
        <SheetClose render={<Button type='button' variant='outline' />}>Cancel</SheetClose>
        <form.AppForm>
          <form.SubmitButton loadingLabel='Starting'>Start subscription</form.SubmitButton>
        </form.AppForm>
      </SheetFooter>
    </form>
  );
}
