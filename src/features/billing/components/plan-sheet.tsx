'use client';

import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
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
import { managedOptionQueries } from '@/features/managed-options/api';
import { ManageOptionsSheet } from '@/features/managed-options/manage-options-sheet';
import { settingsQueries } from '@/features/settings/api/queries';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { CURRENCIES, toAmountText } from '@/lib/money';
import { exchangeRateQueries, planQueries } from '../api/queries';
import { createPlan, updatePlan } from '../api/service';
import type { Plan } from '../api/types';
import { INTERVAL_OPTIONS } from '../constants/options';
import { planFormSchema, type PlanFormValues, type PlanInput } from '../schemas/billing';
import { convertPrices, PlanPricesField } from './plan-prices-field';

export function PlanSheet({ plan, onClose }: { plan: Plan | 'new' | null; onClose: () => void }) {
  return (
    <Sheet open={plan !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-xl'>
        {plan && <PlanForm plan={plan === 'new' ? null : plan} onDone={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function PlanForm({ plan, onDone }: { plan: Plan | null; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { data: settings } = useSuspenseQuery(settingsQueries.current());
  const currency = plan?.currency ?? settings.currency;
  const { data: features = [] } = useSuspenseQuery(managedOptionQueries.list('plan-features'));
  const selectedIds = plan?.featureIds ?? [];
  const changed = (ids: string[]) =>
    ids.length !== selectedIds.length || ids.some((id) => !selectedIds.includes(id));
  const visibleCount = (ids: string[]) =>
    features.filter((item) => item.visible && ids.includes(item.id)).length;
  const rates = useQuery(exchangeRateQueries.current());
  const [showsPrices, setShowsPrices] = useState(false);

  const mutation = useMutation({
    mutationFn: (input: PlanInput) =>
      plan
        ? updatePlan({
            ...input,
            id: plan.id,
            featureIds: changed(input.featureIds) ? input.featureIds : undefined
          })
        : createPlan(input),
    onSuccess: ({ name }) => {
      toast.success(plan ? `${name} saved` : `${name} added`);
      onDone();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: planQueries.all() })
  });
  const defaultValues: PlanFormValues = {
    name: plan?.name ?? '',
    featureIds: selectedIds,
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
    interval: plan?.interval ?? 'MONTH',
    visibility: plan?.visibility ?? 'PUBLIC'
  };
  const form = useAppForm({
    defaultValues,
    validators: {
      onSubmit: planFormSchema.refine(
        ({ featureIds }) => (plan && !changed(featureIds)) || visibleCount(featureIds) >= 3,
        { path: ['featureIds'], message: 'Choose at least three visible features' }
      )
    },
    onSubmitInvalid: ({ value }) => {
      // A price with a problem can't be found while its section is closed
      const { error } = planFormSchema.shape.prices.safeParse(value.prices);
      if (error) flushSync(() => setShowsPrices(true));
      focusFirstError();
    },
    onSubmit: ({ value }) =>
      mutation.mutateAsync(planFormSchema.parse(value)).catch(() => undefined)
  });

  useEffect(() => {
    const price = form.getFieldValue('price');
    if (!rates.data || price === defaultValues.price) return;
    form.setFieldValue('prices', (rows) => convertPrices(rows, price, currency, rates.data));
  }, [currency, form, defaultValues.price, rates.data]);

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
            : 'Set the billing interval, visibility and prices.'}
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className='min-h-0 flex-1 overflow-y-auto p-4'>
        <MutationError error={mutation.error} fallback='Couldn’t save this plan. Try again.' />
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField
              label='Name'
              icon={Icons.tag}
              required
              autoComplete='off'
              placeholder='Premium monthly'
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
                icon={Icons.coins}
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
              <field.SelectField
                label='Billing interval'
                icon={Icons.calendar}
                required
                options={INTERVAL_OPTIONS}
              />
            )}
          />
        </div>
        <form.AppField
          name='visibility'
          children={(field) => (
            <field.SelectField
              label='Visibility'
              icon={Icons.eye}
              required
              options={[
                { value: 'PUBLIC', label: 'Public' },
                { value: 'PRIVATE', label: 'Private' }
              ]}
              description='Public plans appear in the app. Private plans are available through admin invoices.'
            />
          )}
        />
        <PlanPricesField
          form={form}
          fields={{ price: 'price', prices: 'prices' }}
          currency={currency}
          rates={rates.data}
          isRatesError={rates.isError}
          open={showsPrices}
          onOpenChange={setShowsPrices}
        />
        <div className='flex flex-col gap-3'>
          <form.AppField
            name='featureIds'
            mode='array'
            children={(field) => (
              <field.CheckboxGroupField
                label='What’s included'
                required={!plan}
                description={`${visibleCount(field.state.value)} visible features selected. Choose at least three for a new plan.`}
                options={features
                  .filter((item) => item.visible || selectedIds.includes(item.id))
                  .map((item) => ({
                    value: item.id,
                    label: item.visible ? item.name : `${item.name} (hidden)`
                  }))}
              />
            )}
          />
          <ManageOptionsSheet
            group='plan-features'
            trigger={
              <Button type='button' variant='outline' className='self-start'>
                <Icons.add data-icon='inline-start' /> Manage features
              </Button>
            }
          />
        </div>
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
