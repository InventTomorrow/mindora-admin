import type { Invoice } from '../api/types';

/** Only what staff made and nobody has paid. The server checks the same rules. */
export const canEditInvoice = ({ source, status }: Pick<Invoice, 'source' | 'status'>) =>
  source === 'MANUAL' && status === 'UNPAID';

/** Once someone has received an invoice it stays on record, so it can only be cancelled. */
export const canDeleteInvoice = ({
  source,
  status,
  deliveries
}: Pick<Invoice, 'source' | 'status' | 'deliveries'>) =>
  source === 'MANUAL' && status !== 'PAID' && deliveries.length === 0;
