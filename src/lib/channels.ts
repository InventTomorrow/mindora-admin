import * as z from 'zod';

/** How a message reaches a reader. Email goes to the address on their account. */
export const CHANNELS = ['IN_APP', 'EMAIL', 'PUSH'] as const;
export type Channel = (typeof CHANNELS)[number];

export const CHANNEL_LABELS: Record<Channel, string> = {
  IN_APP: 'In the app',
  EMAIL: 'Email',
  PUSH: 'Push notification'
};

export const NOTIFY_MODES = ['PREFERENCES', 'CHANNELS', 'NONE'] as const;

/** Whether to tell the reader, and how. `channels` only counts when the mode is CHANNELS. */
export const notifyChoiceSchema = z
  .object({ mode: z.enum(NOTIFY_MODES), channels: z.array(z.enum(CHANNELS)) })
  .refine(({ mode, channels }) => mode !== 'CHANNELS' || channels.length > 0, {
    path: ['channels'],
    message: 'Choose at least one way to notify them'
  });

export type NotifyChoice = z.infer<typeof notifyChoiceSchema>;

export const listChannels = (channels: readonly Channel[]) =>
  new Intl.ListFormat('en').format(
    channels.map((channel, i) =>
      i ? CHANNEL_LABELS[channel].toLowerCase() : CHANNEL_LABELS[channel]
    )
  );

/** The channels a message goes out on, given what the reader has turned on. */
export function resolveChannels({ mode, channels }: NotifyChoice, preferred: Channel[]): Channel[] {
  if (mode === 'NONE') return [];
  return mode === 'PREFERENCES' ? preferred : channels;
}
