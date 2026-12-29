import { expect, it } from 'vitest';
import { describeDelivery } from './describe-delivery';

it('reads queued, sent and failed email states from invoice deliveries', () => {
  const at = '2027-01-01T00:00:00.000Z';
  expect(
    describeDelivery({ deliveries: [{ at, channel: 'EMAIL', kind: 'INVOICE', status: 'QUEUED' }] })
  ).toBe('Email queued for delivery.');
  expect(
    describeDelivery({ deliveries: [{ at, channel: 'EMAIL', kind: 'INVOICE', status: 'SENT' }] })
  ).toBe('Sent by email.');
  expect(
    describeDelivery({ deliveries: [{ at, channel: 'EMAIL', kind: 'INVOICE', status: 'FAILED' }] })
  ).toBe('It couldn’t be sent.');
});
