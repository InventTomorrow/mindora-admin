/** Currencies with two decimal places, so one amount is always 100 of its smallest unit. */
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'PKR', 'AED'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const currencyName = (code: Currency) =>
  new Intl.DisplayNames('en', { type: 'currency' }).of(code) ?? code;

export const CURRENCY_OPTIONS = CURRENCIES.map((code) => ({
  value: code,
  label: `${currencyName(code)} (${code})`
}));

/** Amounts are whole numbers of cents everywhere except on screen, so sums never drift. */
export const formatMoney = (cents: number, currency: Currency) =>
  new Intl.NumberFormat('en', { style: 'currency', currency }).format(cents / 100);

/** "1,250.5" → 125050. Null when it isn't an amount. */
export function parseMoney(text: string) {
  const clean = text.trim().replaceAll(',', '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(clean)) return null;
  const [whole, fraction = ''] = clean.split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

/** 125050 → "1250.50", for a form field. */
export const toAmountText = (cents: number) => (cents / 100).toFixed(2);

/** `rates` is how much of each currency one unit of the same base buys. Rounds to whole cents. */
export const convertMoney = (
  cents: number,
  from: Currency,
  to: Currency,
  rates: Record<Currency, number>
) => Math.round((cents / rates[from]) * rates[to]);
