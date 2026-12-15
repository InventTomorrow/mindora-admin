import type { Currency } from '@/lib/money';
import type { Plan } from '../api/types';

/** What a plan costs in one currency, or null when it isn't offered in it. */
export const planPriceIn = (
  { price, prices, currency }: Pick<Plan, 'price' | 'prices' | 'currency'>,
  wanted: Currency
) => (wanted === currency ? price : (prices.find((row) => row.currency === wanted)?.price ?? null));

/**
 * The plans on offer in a currency, each at its price there. `keep` is a plan to include even
 * though it has been archived, because the invoice being edited already has it.
 */
export const offeredIn = (plans: Plan[], currency: Currency, keep?: string): Plan[] =>
  plans.flatMap((plan) => {
    const isOffered = plan.status === 'ACTIVE' || plan.id === keep;
    const price = isOffered ? planPriceIn(plan, currency) : null;
    return price ? [{ ...plan, price, currency }] : [];
  });
