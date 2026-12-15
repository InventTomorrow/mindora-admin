import type { ExchangeRates } from '@/features/billing/api/types';
import { today } from '@/lib/calendar-date';

/** Round figures close to the real ones. The server will fetch published rates once a day. */
export const sampleRates = (): ExchangeRates => ({
  asOf: today(),
  source: 'sample data',
  rates: { USD: 1, EUR: 0.86, GBP: 0.75, PKR: 281, AED: 3.67 }
});
