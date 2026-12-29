'use client';

import { useId } from 'react';
import { Icons } from '@/components/icons';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { formatDay } from '@/lib/calendar-date';
import { withFieldGroup } from '@/lib/form';
import { convertMoney, currencyName, parseMoney, toAmountText, type Currency } from '@/lib/money';
import type { ExchangeRates } from '../api/types';
import type { PlanFormValues } from '../schemas/billing';

type Rows = PlanFormValues['prices'];

/** Fills in every price nobody has set by hand. */
export const convertPrices = (
  rows: Rows,
  price: string,
  from: Currency,
  rates: ExchangeRates | undefined
): Rows => {
  if (!rates) return rows;
  return rows.map((row) =>
    row.isCustom ? row : { ...row, price: convertText(price, from, row.currency, rates) }
  );
};

function convertText(price: string, from: Currency, to: Currency, rates?: ExchangeRates) {
  const cents = parseMoney(price);
  return cents && rates ? toAmountText(convertMoney(cents, from, to, rates.rates)) : '';
}

/** "12% above the converted 7.73", so a price set by hand can be compared at a glance. */
function compare(price: string, converted: string) {
  const [mine, theirs] = [parseMoney(price), parseMoney(converted)];
  if (!mine) return 'Readers see the main price when this is blank.';
  if (!theirs) return 'Set by hand';
  const percent = Math.round((mine / theirs - 1) * 100);
  if (percent === 0) return `Set by hand, same as the converted ${converted}`;
  return `${Math.abs(percent)}% ${percent > 0 ? 'above' : 'below'} the converted ${converted}`;
}

const defaultValues: Pick<PlanFormValues, 'price' | 'prices'> = { price: '', prices: [] };

/** The plan's price in every other currency: converted from the main one until someone edits it. */
export const PlanPricesField = withFieldGroup({
  defaultValues,
  props: { currency: 'USD', rates: undefined, isRatesError: false, open: false } as {
    currency: Currency;
    rates?: ExchangeRates;
    isRatesError: boolean;
    open: boolean;
    onOpenChange?: (open: boolean) => void;
  },
  render: function PlanPricesRender({ group, currency, rates, isRatesError, open, onOpenChange }) {
    return (
      <Accordion
        value={open ? ['prices'] : []}
        onValueChange={(value) => onOpenChange?.(value.includes('prices'))}
        className='rounded-lg border'
      >
        <AccordionItem value='prices'>
          <AccordionTrigger className='items-center gap-3 px-3 py-3'>
            <Icons.coins aria-hidden className='text-muted-foreground size-4 shrink-0' />
            <span className='min-w-0 flex-1'>
              <span className='block'>Regional prices</span>
              <group.Subscribe selector={(state) => summarise(state.values.prices)}>
                {(summary) => (
                  <span className='text-muted-foreground block text-xs font-normal'>{summary}</span>
                )}
              </group.Subscribe>
            </span>
          </AccordionTrigger>
          <AccordionContent className='px-3'>
            <p className='text-muted-foreground'>
              Set a price for each supported currency. Leave a price blank to use the {currency}{' '}
              price in the app.
            </p>
            <group.Subscribe selector={(state) => state.values.price}>
              {(price) => (
                <ul className='mb-3 divide-y border-y'>
                  {group.state.values.prices.map((row, i) => (
                    <group.Field key={row.currency} name={`prices[${i}]`}>
                      {(field) => (
                        <PriceRow
                          row={field.state.value}
                          converted={convertText(price, currency, row.currency, rates)}
                          errors={field.state.meta.isTouched ? field.state.meta.errors : []}
                          onChange={field.handleChange}
                        />
                      )}
                    </group.Field>
                  ))}
                </ul>
              )}
            </group.Subscribe>
            <p className='text-muted-foreground text-xs' role={isRatesError ? 'alert' : undefined}>
              {rates
                ? `Converted with rates from ${rates.source}, ${formatDay(rates.asOf)}.`
                : isRatesError
                  ? 'Exchange rates are unavailable. You can enter prices manually.'
                  : 'Loading exchange rates'}
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  }
});

function summarise(rows: Rows) {
  const custom = rows.filter((row) => row.isCustom && row.price).length;
  const converted = rows.filter((row) => !row.isCustom && row.price).length;
  if (!custom && !converted) return 'No regional prices set';
  return [converted && `${converted} converted`, custom && `${custom} set by hand`]
    .filter(Boolean)
    .join(', ');
}

function PriceRow({
  row,
  converted,
  errors,
  onChange
}: {
  row: Rows[number];
  converted: string;
  errors: ({ message?: string } | undefined)[];
  onChange: (row: Rows[number]) => void;
}) {
  const id = useId();
  const isInvalid = errors.length > 0;
  const hintId = `${id}-hint`;
  return (
    <li className='py-3'>
      <Field data-invalid={isInvalid} className='gap-1'>
        <div className='grid grid-cols-[minmax(0,1fr)_5.75rem_2rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_2rem]'>
          <div className='flex min-w-0 flex-col items-start gap-1'>
            <FieldLabel htmlFor={id}>
              {row.currency} <span className='sr-only'>{currencyName(row.currency)}</span>
            </FieldLabel>
            <Badge variant='outline'>
              {row.price ? (row.isCustom ? 'Manual' : 'Converted') : 'No price'}
            </Badge>
          </div>
          <Input
            id={id}
            inputMode='decimal'
            autoComplete='off'
            className='text-right tabular-nums'
            value={row.price}
            placeholder='—'
            aria-invalid={isInvalid}
            aria-describedby={isInvalid ? `${id}-error` : row.isCustom ? hintId : undefined}
            onChange={(e) => onChange({ ...row, price: e.target.value, isCustom: true })}
          />
          {row.isCustom && converted && (
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label={`Use the converted price in ${row.currency}`}
              title='Use the converted price'
              onClick={() => onChange({ ...row, price: converted, isCustom: false })}
            >
              <Icons.renew data-icon='inline-start' />
            </Button>
          )}
        </div>
        {row.isCustom && !isInvalid && (
          <FieldDescription id={hintId} className='text-xs'>
            {compare(row.price, converted)}
          </FieldDescription>
        )}
        {isInvalid && <FieldError id={`${id}-error`} errors={errors} />}
      </Field>
    </li>
  );
}
