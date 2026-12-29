import { CHANNEL_LABELS } from '@/lib/channels';
import type { Invoice } from '../api/types';

/** For the message after sending: "Sent by email and in the app." */
export function describeDelivery({ deliveries }: Pick<Invoice, 'deliveries'>) {
  const last = deliveries.at(-1);
  if (!last) return 'Nothing was sent.';
  const batch = deliveries.filter((delivery) => delivery.at === last.at);
  const ways = batch
    .filter((delivery) => delivery.status === 'SENT')
    .map(({ channel }) =>
      channel === 'IN_APP' ? 'in the app' : `by ${CHANNEL_LABELS[channel].toLowerCase()}`
    );
  const sent = ways.length ? `Sent ${new Intl.ListFormat('en').format(ways)}.` : '';
  if (batch.some((delivery) => delivery.status === 'QUEUED')) {
    return sent ? `${sent} Email queued for delivery.` : 'Email queued for delivery.';
  }
  return sent || 'It couldn’t be sent.';
}
