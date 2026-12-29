'use client';

import { Icons } from '@/components/icons';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { fromCalendarDate, today } from '@/lib/calendar-date';
import { withFieldGroup } from '@/lib/form';
import { useFieldContext, useFieldId, useFieldInvalid } from '@/lib/form-context';
import { formatMoney, toAmountText } from '@/lib/money';
import type { Plan, PlanInterval } from '../api/types';
import { INTERVAL_LABELS } from '../constants/options';
import type { InvoiceFormValues } from '../schemas/billing';
import { describePeriod } from '../utils/plan-period';

type Charges = InvoiceFormValues['charges'];

const NO_PLAN = 'none';

/** Choosing a plan fills in what it costs and the period it covers. */
function PlanSelect({ plans }: { plans: Plan[] }) {
  const field = useFieldContext<Charges['plan']>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();
  const chosen = plans.find((plan) => plan.id === field.state.value?.id);
  const options = [
    { value: NO_PLAN, label: 'No plan' },
    ...plans.map((plan) => ({
      value: plan.id,
      label: `${plan.name}, ${formatMoney(plan.price, plan.currency)} ${INTERVAL_LABELS[plan.interval]}`
    }))
  ];

  const choose = (id: string | null) => {
    const plan = plans.find((p) => p.id === id);
    if (!plan) return field.handleChange(null);
    const { quantity = 1, startsOn = fromCalendarDate(today()) } = field.state.value ?? {};
    field.handleChange({ id: plan.id, quantity, startsOn, price: toAmountText(plan.price) });
  };

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={fieldId}>Plan</FieldLabel>
      <Select items={options} value={field.state.value?.id ?? NO_PLAN} onValueChange={choose}>
        <SelectTrigger
          id={fieldId}
          className='w-full min-w-0'
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
        >
          <Icons.pro aria-hidden className='text-muted-foreground' />
          <SelectValue className='min-w-0' />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {plans.length === 0 && (
        <FieldDescription>No plans have a price in this currency.</FieldDescription>
      )}
      {chosen && chosen.features.length > 0 && (
        <FieldDescription>Includes: {chosen.features.join(', ')}.</FieldDescription>
      )}
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}

const defaultValues: Charges = { plan: null, lines: [] };

export const InvoicePlanFields = withFieldGroup({
  defaultValues,
  props: {
    plans: [],
    currency: 'USD',
    onPlanChange: () => {}
  } as {
    plans: Plan[];
    currency: string;
    onPlanChange: (plan: Charges['plan']) => void;
    invoicePlanId?: string;
    invoicePlanInterval?: PlanInterval;
  },
  render: function InvoicePlanFieldsRender({
    group,
    plans,
    currency,
    onPlanChange,
    invoicePlanId,
    invoicePlanInterval
  }) {
    return (
      <FieldGroup>
        <group.AppField
          name='plan'
          listeners={{ onChange: ({ value }) => onPlanChange(value) }}
          children={() => <PlanSelect plans={plans} />}
        />
        <group.Subscribe selector={(state) => state.values.plan}>
          {(chosen) => {
            const plan = plans.find((p) => p.id === chosen?.id);
            if (!chosen || !plan) return null;
            const interval = (chosen.id === invoicePlanId && invoicePlanInterval) || plan.interval;
            return (
              <div
                role='group'
                aria-label={plan.name}
                className='grid grid-cols-2 items-start gap-4 sm:grid-cols-3'
              >
                <group.AppField
                  name='plan.quantity'
                  listeners={{
                    onChange: ({ value }) => onPlanChange({ ...chosen, quantity: value ?? 0 })
                  }}
                  children={(field) => (
                    <field.TextField
                      label={interval === 'MONTH' ? 'Months' : 'Years'}
                      icon={Icons.listNumbers}
                      type='number'
                      min={1}
                      max={999}
                    />
                  )}
                />
                <group.AppField
                  name='plan.price'
                  children={(field) => (
                    <field.TextField
                      label={`Price per ${interval === 'MONTH' ? 'month' : 'year'} (${currency})`}
                      icon={Icons.coins}
                      placeholder='e.g. 12.50'
                      required
                      inputMode='decimal'
                      autoComplete='off'
                    />
                  )}
                />
                <div className='col-span-2 sm:col-span-1'>
                  <group.AppField
                    name='plan.startsOn'
                    listeners={{
                      onChange: ({ value }) =>
                        onPlanChange({ ...chosen, startsOn: value ?? undefined })
                    }}
                    children={(field) => (
                      <field.DatePickerField
                        label='Period starts'
                        required
                        description={describePeriod(
                          chosen.startsOn,
                          plan.interval,
                          chosen.quantity
                        )}
                      />
                    )}
                  />
                </div>
              </div>
            );
          }}
        </group.Subscribe>
      </FieldGroup>
    );
  }
});
