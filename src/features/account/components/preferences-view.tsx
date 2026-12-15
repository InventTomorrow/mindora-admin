'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useStaff } from '@/features/auth/components/staff-provider';
import { NOTIFICATION_TOPICS, type NotificationTopic } from '@/features/notifications/api/types';
import { TOPICS } from '@/features/notifications/constants/topics';
import { useIsClient } from '@/hooks/use-is-client';
import { getErrorMessage } from '@/lib/api-error';
import { CURRENCIES, CURRENCY_OPTIONS } from '@/lib/money';
import { can } from '@/lib/permissions';
import { accountMutations, accountQueries } from '../api/queries';
import { STAFF_CHANNELS } from '../schemas/account';

type StaffChannel = (typeof STAFF_CHANNELS)[number];

const CHANNEL_HEADINGS: Record<StaffChannel, string> = { IN_APP: 'In this app', EMAIL: 'Email' };

const THEMES = [
  { value: 'system', label: 'Same as my device', icon: 'laptop' },
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'dark', label: 'Dark', icon: 'moon' }
] as const;

export function PreferencesView() {
  const canBill = useCan('billing.manage');
  return (
    <div className='flex max-w-2xl flex-col gap-8'>
      <section className='flex flex-col items-start gap-3'>
        <h2 id='appearance' className='text-base font-semibold'>
          Appearance
        </h2>
        <ThemeChoice />
      </section>
      {canBill && (
        <section className='flex flex-col items-start gap-3 border-t pt-8'>
          <h2 id='currency' className='text-base font-semibold'>
            Default currency
          </h2>
          <CurrencyChoice />
        </section>
      )}
      <section className='flex flex-col gap-3 border-t pt-8'>
        <h2 className='text-base font-semibold'>Notifications</h2>
        <NotificationChoices />
      </section>
    </div>
  );
}

function ThemeChoice() {
  const { theme, setTheme } = useTheme();
  // The server can't know the choice: it's kept in this browser
  const isClient = useIsClient();
  return (
    <>
      <p className='text-muted-foreground text-sm'>Kept in this browser only.</p>
      <ToggleGroup
        variant='outline'
        aria-labelledby='appearance'
        className='flex-wrap'
        value={isClient && theme ? [theme] : []}
        onValueChange={([next]) => next && setTheme(next)}
      >
        {THEMES.map(({ value, label, icon }) => {
          const Icon = Icons[icon];
          return (
            <ToggleGroupItem key={value} value={value}>
              <Icon /> {label}
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
    </>
  );
}

/** Each choice saves at once, so it shows at once and goes back if saving fails. */
function useSavePreferences() {
  const queryClient = useQueryClient();
  const { queryKey } = accountQueries.preferences();
  return useMutation({
    ...accountMutations.updatePreferences(),
    // One at a time: each save sends every preference
    scope: { id: 'preferences' },
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, next);
      return { previous };
    },
    onError: (error, _next, context) => {
      queryClient.setQueryData(queryKey, context?.previous);
      toast.error(getErrorMessage(error, 'Couldn’t save that. Try again.'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey })
  });
}

const SAME_AS_BUSINESS = 'business';
const CURRENCY_CHOICES = [
  { value: SAME_AS_BUSINESS, label: 'Same as the business' },
  ...CURRENCY_OPTIONS
];

function CurrencyChoice() {
  const { data: preferences } = useSuspenseQuery(accountQueries.preferences());
  const mutation = useSavePreferences();
  return (
    <>
      <p id='currency-hint' className='text-muted-foreground text-sm'>
        New invoices you create start in this currency. You can change it on each one.
      </p>
      <Select
        items={CURRENCY_CHOICES}
        value={preferences.currency ?? SAME_AS_BUSINESS}
        onValueChange={(value) =>
          mutation.mutate({
            ...preferences,
            currency: CURRENCIES.find((code) => code === value) ?? null
          })
        }
      >
        <SelectTrigger
          aria-labelledby='currency'
          aria-describedby='currency-hint'
          className='w-full sm:w-72'
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {CURRENCY_CHOICES.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </>
  );
}

function NotificationChoices() {
  const { role, email } = useStaff();
  const { data: preferences } = useSuspenseQuery(accountQueries.preferences());
  const mutation = useSavePreferences();
  const topics = NOTIFICATION_TOPICS.filter((topic) => can(role, TOPICS[topic].permission));

  if (topics.length === 0) {
    return (
      <p className='text-muted-foreground text-sm'>
        Nothing to choose yet. Your role doesn’t get any notifications so far.
      </p>
    );
  }

  const toggle = (topic: NotificationTopic, channel: StaffChannel, isOn: boolean) => {
    const others = preferences.notifications[topic].filter((c) => c !== channel);
    mutation.mutate({
      ...preferences,
      notifications: {
        ...preferences.notifications,
        [topic]: isOn ? [...others, channel] : others
      }
    });
  };

  return (
    <>
      <p className='text-muted-foreground text-sm'>
        Changes are saved as you make them. Emails go to {email}.
      </p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className='pl-0'>Tell me about</TableHead>
            {STAFF_CHANNELS.map((channel) => (
              <TableHead key={channel} className='w-24 text-center'>
                {CHANNEL_HEADINGS[channel]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {topics.map((topic) => (
            <TableRow key={topic}>
              <TableCell className='py-3 pl-0 whitespace-normal'>
                <span className='block font-medium'>{TOPICS[topic].label}</span>
                <span className='text-muted-foreground block text-sm'>
                  {TOPICS[topic].description}
                </span>
              </TableCell>
              {STAFF_CHANNELS.map((channel) => (
                <TableCell key={channel} className='text-center'>
                  <Checkbox
                    aria-label={`${TOPICS[topic].label}: ${CHANNEL_HEADINGS[channel].toLowerCase()}`}
                    checked={preferences.notifications[topic].includes(channel)}
                    onCheckedChange={(isOn) => toggle(topic, channel, isOn)}
                    className='mx-auto'
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  );
}
