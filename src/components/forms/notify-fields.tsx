'use client';

import { CHANNELS, CHANNEL_LABELS, listChannels, type Channel } from '@/lib/channels';
import type { NotifyChoice } from '@/lib/channels';
import { withFieldGroup } from '@/lib/form';

const defaultValues: NotifyChoice = { mode: 'PREFERENCES', channels: [] };

function describePreferences(preferred: Channel[] | undefined) {
  if (!preferred) return 'Each user chooses how they hear about billing.';
  return preferred.length > 0
    ? `They chose: ${listChannels(preferred)}.`
    : 'They turned off billing messages, so nothing will be sent.';
}

/**
 * Whether to tell a user about an invoice, and how. `preferred` is what one user chose; leave it
 * out when the choice is for everyone.
 */
export const NotifyFields = withFieldGroup({
  defaultValues,
  props: { label: 'Tell the user', allowNone: true } as {
    label: string;
    allowNone: boolean;
    preferred?: Channel[];
  },
  render: function NotifyFieldsRender({ group, label, allowNone, preferred }) {
    return (
      <>
        <group.AppField
          name='mode'
          children={(field) => (
            <field.ChoiceCardsField
              label={label}
              options={[
                {
                  value: 'PREFERENCES',
                  label: 'By their preferences',
                  description: describePreferences(preferred)
                },
                {
                  value: 'CHANNELS',
                  label: 'Only the ways I choose',
                  description: 'Uses these even if the user prefers something else.'
                },
                ...(allowNone
                  ? [
                      {
                        value: 'NONE',
                        label: 'Don’t tell them',
                        description: 'Nothing is sent. You can send the invoice later.'
                      }
                    ]
                  : [])
              ]}
            />
          )}
        />
        <group.Subscribe selector={(state) => state.values.mode === 'CHANNELS'}>
          {(isChoosing) =>
            isChoosing && (
              <group.AppField
                name='channels'
                mode='array'
                children={(field) => (
                  <field.CheckboxGroupField
                    label='Send by'
                    options={CHANNELS.map((channel) => ({
                      value: channel,
                      label:
                        preferred && !preferred.includes(channel)
                          ? `${CHANNEL_LABELS[channel]} (turned off by this user)`
                          : CHANNEL_LABELS[channel]
                    }))}
                  />
                )}
              />
            )
          }
        </group.Subscribe>
      </>
    );
  }
});
