'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { buttonVariants } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { PopoverTitle } from '@/components/ui/popover';
import { Skeleton } from '@/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { notificationQueries } from '../api/queries';
import { useMarkRead } from '../hooks/use-mark-read';
import { NotificationItem } from './notification-item';

const RECENT = { page: 1, pageSize: 6 };

/** The latest notifications, opened from the bell. The full history is on its own page. */
export function NotificationPanel({ onClose }: { onClose: () => void }) {
  // Opening it is asking "what's new?", so it always checks again behind what it already has
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    ...notificationQueries.list(RECENT),
    refetchOnMount: 'always'
  });
  const markAllRead = useMarkRead();

  return (
    <>
      <div className='flex flex-wrap items-center gap-2 border-b px-3 py-2'>
        <PopoverTitle className='me-auto text-base font-semibold'>Notifications</PopoverTitle>
        <LoadingButton
          variant='ghost'
          size='sm'
          disabled={!data?.unreadCount}
          loading={markAllRead.isPending}
          onClick={() => markAllRead.mutate(undefined)}
        >
          <Icons.checks /> Mark all as read
        </LoadingButton>
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href='/dashboard/preferences'
                onClick={onClose}
                aria-label='Choose what you hear about'
                className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
              />
            }
          >
            <Icons.adjustments />
          </TooltipTrigger>
          <TooltipContent>Choose what you hear about</TooltipContent>
        </Tooltip>
      </div>

      <div className='max-h-[min(28rem,60dvh)] overflow-y-auto' aria-busy={isPending}>
        {data ? (
          data.items.length > 0 ? (
            <ul className='divide-y'>
              {data.items.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onOpen={onClose}
                />
              ))}
            </ul>
          ) : (
            <ListEmpty
              icon='inbox'
              title='Nothing here yet'
              description='You’ll see invoices, books and team news here.'
            />
          )
        ) : isError ? (
          <div role='alert' className='flex flex-col items-center gap-3 px-4 py-10 text-center'>
            <p>Couldn’t load your notifications.</p>
            <LoadingButton variant='outline' loading={isFetching} onClick={() => void refetch()}>
              Try again
            </LoadingButton>
          </div>
        ) : (
          <PanelSkeleton />
        )}
      </div>

      <div className='border-t p-2'>
        <Link
          href='/dashboard/notifications'
          onClick={onClose}
          className={cn(buttonVariants({ variant: 'ghost' }), 'w-full')}
        >
          View all notifications
        </Link>
      </div>
    </>
  );
}

function PanelSkeleton() {
  return (
    <div className='divide-y'>
      <span className='sr-only'>Loading notifications</span>
      {[0, 1, 2].map((row) => (
        <div key={row} className='flex gap-3 p-4'>
          <Skeleton className='size-9 rounded-lg' />
          <div className='flex flex-1 flex-col gap-2'>
            <Skeleton className='h-4 w-3/5' />
            <Skeleton className='h-4 w-4/5' />
          </div>
        </div>
      ))}
    </div>
  );
}
