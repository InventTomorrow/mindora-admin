import { CHANNEL_LABELS } from '@/lib/channels';
import type { Invoice } from '../api/types';

/** For the message after sending: "Sent by email and in the app." */
export function describeDelivery({ deliveries }: Pick<Invoice, 'deliveries'>) {
  const last = deliveries.at(-1);
  if (!last) return 'Nothing was sent.';
  const sent = deliveries.filter((d) => d.at === last.at && d.status === 'SENT');
  const ways = sent.map(({ channel }) =>
    channel === 'IN_APP' ? 'in the app' : `by ${CHANNEL_LABELS[channel].toLowerCase()}`
  );
  return ways.length > 0
    ? `Sent ${new Intl.ListFormat('en').format(ways)}.`
    : 'It couldn’t be sent.';
}
