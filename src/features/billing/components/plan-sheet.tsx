'use client';

import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'sonner';
import { MutationError } from '@/components/forms/mutation-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { settingsQueries } from '@/features/settings/api/queries';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { CURRENCIES, toAmountText } from '@/lib/money';
import { exchangeRateQueries, planQueries } from '../api/queries';
import { createPlan, updatePlan } from '../api/service';
import type { Plan } from '../api/types';
import { INTERVAL_OPTIONS } from '../constants/options';
import {
  MAX_FEATURE_LENGTH,
  MAX_FEATURES,
  planFormSchema,
  type PlanFormValues,
  type PlanInput
} from '../schemas/billing';
import { convertPrices, PlanPricesField } from './plan-prices-field';

export function PlanSheet({ plan, onClose }: { plan: Plan | 'new' | null; onClose: () => void }) {
  return (
    <Sheet open={plan !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-md'>
        {plan && <PlanForm plan={plan === 'new' ? null : plan} onDone={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function PlanForm({ plan, onDone }: { plan: Plan | null; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { data: settings } = useSuspenseQuery(settingsQueries.current());
  const currency = plan?.currency ?? settings.currency;
  const rates = useQuery(exchangeRateQueries.current());
  const [showsPrices, setShowsPrices] = useState(false);

  const mutation = useMutation({
    mutationFn: (input: PlanInput) =>
      plan ? updatePlan({ ...input, id: plan.id }) : createPlan(input),
    onSuccess: ({ name }) => {
      toast.success(plan ? `${name} saved` : `${name} added`);
      onDone();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: planQueries.all() })
  });
  const defaultValues: PlanFormValues = {
    name: plan?.name ?? '',
    // A new plan starts with one empty line to fill in
    features: plan?.features ?? [''],
    price: plan ? toAmountText(plan.price) : '',
    prices: CURRENCIES.filter((code) => code !== currency).map((code) => {
      const saved = plan?.prices.find((row) => row.currency === code);
      return {
        currency: code,
        price: saved ? toAmountText(saved.price) : '',
        // One left out of a saved plan stays out until someone fills it in
        isCustom: saved?.isCustom ?? plan !== null
      };
    }),
    interval: plan?.interval ?? 'MONTH'
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: planFormSchema },
    onSubmitInvalid: ({ value }) => {
      // A price with a problem can't be found while its section is closed
      const { error } = planFormSchema.shape.prices.safeParse(value.prices);
      if (error) flushSync(() => setShowsPrices(true));
      focusFirstError();
    },
    onSubmit: ({ value }) =>
      mutation.mutateAsync(planFormSchema.parse(value)).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='flex h-full min-h-0 flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <SheetHeader>
        <SheetTitle>{plan ? `Edit ${plan.name}` : 'Add a plan'}</SheetTitle>
        <SheetDescription>
          {plan
            ? 'A new price applies to people who subscribe from now on. Current subscribers keep theirs.'
            : 'We send an invoice at the end of each period.'}
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className='min-h-0 flex-1 overflow-y-auto p-4'>
        <MutationError error={mutation.error} fallback='Couldn’t save this plan. Try again.' />
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField
              label='Name'
              required
              autoComplete='off'
              placeholder='Premium monthly'
            />
          )}
        />
        <form.AppField
          name='features'
          children={(field) => (
            <field.TextListField
              label='What’s included'
              description='People read this list before they subscribe.'
              itemLabel='Included'
              addLabel='Add a line'
              placeholder='Offline reading'
              maxLength={MAX_FEATURE_LENGTH}
              maxItems={MAX_FEATURES}
            />
          )}
        />
        <div className='grid gap-5 sm:grid-cols-2'>
          <form.AppField
            name='price'
            listeners={{
              onChange: ({ value, fieldApi }) =>
                fieldApi.form.setFieldValue('prices', (rows) =>
                  convertPrices(rows, value, currency, rates.data)
                )
            }}
            children={(field) => (
              <field.TextField
                label={`Price in ${currency}`}
                required
                inputMode='decimal'
                autoComplete='off'
                placeholder='8.99'
              />
            )}
          />
          <form.AppField
            name='interval'
            children={(field) => (
              <field.SelectField label='Billed' required options={INTERVAL_OPTIONS} />
            )}
          />
        </div>
        <PlanPricesField
          form={form}
          fields={{ price: 'price', prices: 'prices' }}
          currency={currency}
          rates={rates.data}
          isRatesError={rates.isError}
          open={showsPrices}
          onOpenChange={setShowsPrices}
        />
      </FieldGroup>
      <SheetFooter className='flex-row justify-end border-t'>
        <SheetClose render={<Button variant='outline' />}>Cancel</SheetClose>
        <form.AppForm>
          <form.SubmitButton loadingLabel='Saving'>
            {plan ? 'Save changes' : 'Add plan'}
          </form.SubmitButton>
        </form.AppForm>
      </SheetFooter>
    </form>
  );
}
