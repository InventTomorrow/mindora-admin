'use client';

import { useId } from 'react';
import { Icons } from '@/components/icons';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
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
): Rows =>
  rows.map((row) =>
    row.isCustom ? row : { ...row, price: convertText(price, from, row.currency, rates) }
  );

function convertText(price: string, from: Currency, to: Currency, rates?: ExchangeRates) {
  const cents = parseMoney(price);
  return cents && rates ? toAmountText(convertMoney(cents, from, to, rates.rates)) : '';
}

/** "12% above the converted 7.73", so a price set by hand can be compared at a glance. */
function compare(price: string, converted: string) {
  const [mine, theirs] = [parseMoney(price), parseMoney(converted)];
  if (!mine) return 'Not offered. Readers there pay the main price.';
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
        className='border-y'
      >
        <AccordionItem value='prices'>
          <AccordionTrigger>
            <span>
              <span className='block'>Prices in other currencies</span>
              <group.Subscribe selector={(state) => summarise(state.values.prices)}>
                {(summary) => (
                  <span className='text-muted-foreground block font-normal'>{summary}</span>
                )}
              </group.Subscribe>
            </span>
          </AccordionTrigger>
          {/* Room for the focus rings, which the panel would otherwise clip */}
          <AccordionContent className='flex flex-col gap-4 px-1 pb-4'>
            <p className='text-muted-foreground'>
              Readers everywhere see the {currency} price for now. These are ready for when prices
              follow a reader’s region, and for invoices in another currency.
            </p>
            <group.Subscribe selector={(state) => state.values.price}>
              {(price) => (
                <ul className='flex flex-col gap-3'>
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
                  ? 'Couldn’t load the exchange rates, so nothing is converted. You can still type prices.'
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
  if (!custom && !converted) return 'Enter a price to convert it';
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
    <li>
      <Field data-invalid={isInvalid} className='gap-1'>
        <div className='grid grid-cols-[minmax(0,1fr)_7.5rem_2.25rem] items-center gap-2'>
          <FieldLabel htmlFor={id} className='min-w-0'>
            {currencyName(row.currency)} ({row.currency})
          </FieldLabel>
          <Input
            id={id}
            inputMode='decimal'
            autoComplete='off'
            className='text-right tabular-nums'
            value={row.price}
            aria-invalid={isInvalid}
            aria-describedby={isInvalid ? `${id}-error` : row.isCustom ? hintId : undefined}
            onChange={(e) => onChange({ ...row, price: e.target.value, isCustom: true })}
          />
          {row.isCustom && converted && (
            <Button
              type='button'
              variant='ghost'
              size='icon'
              aria-label={`Use the converted price in ${row.currency}`}
              title='Use the converted price'
              onClick={() => onChange({ ...row, price: converted, isCustom: false })}
            >
              <Icons.renew />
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
