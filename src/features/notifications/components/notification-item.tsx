'use client';

import Link from 'next/link';
import { Icons } from '@/components/icons';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useMarkRead } from '../hooks/use-mark-read';
import { useRemoveNotification } from '../hooks/use-remove-notification';
import type { StaffNotification } from '../api/types';
import { TOPICS } from '../constants/topics';

/** Opens what it's about and marks itself as read, or is marked as read without opening. */
export function NotificationItem({
  notification: { id, topic, title, body, href, isRead, createdAt },
  canRemove = false,
  onOpen
}: {
  notification: StaffNotification;
  canRemove?: boolean;
  onOpen?: () => void;
}) {
  const markRead = useMarkRead();
  const remove = useRemoveNotification();
  const Icon = Icons[TOPICS[topic].icon];
  return (
    <li className='hover:bg-muted relative flex items-start'>
      <Link
        href={href}
        onClick={() => {
          if (!isRead) markRead.mutate([id]);
          onOpen?.();
        }}
        className='focus-visible:ring-ring flex min-w-0 flex-1 items-start gap-3 p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset'
      >
        <Icon aria-hidden='true' className='text-muted-foreground mt-0.5 size-5 shrink-0' />
        <span className='min-w-0 flex-1'>
          <span className={cn('block text-pretty', !isRead && 'font-semibold')}>
            {!isRead && <span className='sr-only'>Unread: </span>}
            {title}
          </span>
          <span className='text-muted-foreground block text-sm text-pretty'>{body}</span>
          <RelativeTime value={createdAt} className='text-muted-foreground text-sm' />
        </span>
      </Link>
      {!isRead && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant='ghost'
                size='icon'
                className='mt-2 mr-2 shrink-0'
                aria-label={`Mark “${title}” as read`}
                disabled={markRead.isPending}
                onClick={() => markRead.mutate([id])}
              />
            }
          >
            <span aria-hidden='true' className='bg-primary size-2 rounded-full' />
          </TooltipTrigger>
          <TooltipContent>Mark as read</TooltipContent>
        </Tooltip>
      )}
      {canRemove && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                variant='ghost'
                size='icon'
                className='mt-2 mr-2 shrink-0'
                aria-label={`Remove “${title}”`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(id)}
              />
            }
          >
            <Icons.close />
          </TooltipTrigger>
          <TooltipContent>Remove</TooltipContent>
        </Tooltip>
      )}
    </li>
  );
}
