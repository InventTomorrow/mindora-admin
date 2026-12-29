'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { parseAsBoolean, parseAsInteger, useQueryStates } from 'nuqs';
import { useDeferredValue } from 'react';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { notificationQueries } from '../api/queries';
import { useMarkRead } from '../hooks/use-mark-read';
import { toNotificationFilters } from '../utils/filters';
import { NotificationItem } from './notification-item';

export function NotificationList() {
  const [{ page, unread }, setQuery] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    unread: parseAsBoolean.withDefault(false)
  });
  // Keeps the current list on screen while the next one loads
  const isUnreadOnly = useDeferredValue(unread);
  const shownPage = useDeferredValue(page);
  const { data } = useSuspenseQuery(
    notificationQueries.list(toNotificationFilters(shownPage, isUnreadOnly))
  );
  const markAllRead = useMarkRead();

  return (
    <div className='flex max-w-3xl flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <ToggleGroup
          variant='outline'
          aria-label='Show'
          value={[unread ? 'unread' : 'all']}
          onValueChange={([next]) =>
            next && void setQuery({ unread: next === 'unread', page: null })
          }
        >
          <ToggleGroupItem value='all'>All</ToggleGroupItem>
          <ToggleGroupItem value='unread'>
            Unread{data.unreadCount > 0 && ` (${data.unreadCount})`}
          </ToggleGroupItem>
        </ToggleGroup>
        <LoadingButton
          variant='ghost'
          disabled={data.unreadCount === 0}
          loading={markAllRead.isPending}
          onClick={() => markAllRead.mutate(undefined)}
        >
          <Icons.checks /> Mark all as read
        </LoadingButton>
      </div>

      {data.items.length === 0 ? (
        <ListEmpty
          icon='inbox'
          title={isUnreadOnly ? 'You’re up to date' : 'Nothing here yet'}
          description={
            isUnreadOnly
              ? 'Every notification has been read.'
              : 'Choose what you hear about in your preferences.'
          }
        />
      ) : (
        <ul
          className='divide-y overflow-hidden rounded-xl border'
          aria-busy={page !== shownPage || unread !== isUnreadOnly}
        >
          {data.items.map((notification) => (
            <NotificationItem key={notification.id} notification={notification} canRemove />
          ))}
        </ul>
      )}

      {data.pages > 1 && (
        <nav aria-label='Pages' className='flex items-center justify-between gap-2'>
          <Button
            variant='outline'
            disabled={page <= 1}
            onClick={() => void setQuery({ page: page - 1 })}
          >
            <Icons.chevronLeft /> Newer
          </Button>
          <p className='text-muted-foreground text-sm'>
            Page {data.page} of {data.pages}
          </p>
          <Button
            variant='outline'
            disabled={page >= data.pages}
            onClick={() => void setQuery({ page: page + 1 })}
          >
            Older <Icons.chevronRight />
          </Button>
        </nav>
      )}
    </div>
  );
}
