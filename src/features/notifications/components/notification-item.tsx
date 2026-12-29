'use client';

import Link from 'next/link';
import { Icons } from '@/components/icons';
import { RelativeTime } from '@/components/relative-time';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { useMarkRead } from '../hooks/use-mark-read';
import { useRemoveNotification } from '../hooks/use-remove-notification';
import type { UserNotification } from '../api/types';
import { TOPICS } from '../constants/topics';

/** Opens what it's about and marks itself as read, or is marked as read without opening. */
export function NotificationItem({
  notification: { id, topic, title, body, href, isRead, createdAt },
  canRemove = false,
  onOpen
}: {
  notification: UserNotification;
  canRemove?: boolean;
  onOpen?: () => void;
}) {
  const markRead = useMarkRead();
  const remove = useRemoveNotification();
  const { icon, category } = TOPICS[topic];
  const Icon = Icons[icon];
  return (
    <li
      className={cn(
        'flex items-start gap-1',
        isRead ? 'hover:bg-muted/50' : 'bg-muted/50 hover:bg-muted'
      )}
    >
      <Link
        href={href}
        onClick={() => {
          if (!isRead) markRead.mutate([id]);
          onOpen?.();
        }}
        className='focus-visible:ring-ring flex min-w-0 flex-1 items-start gap-3 p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset'
      >
        <span className='bg-info/10 text-info flex size-9 shrink-0 items-center justify-center rounded-lg'>
          <Icon aria-hidden='true' className='size-4' />
        </span>
        <span className='flex min-w-0 flex-1 flex-col gap-1'>
          <span className='text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs'>
            {!isRead && <span aria-hidden='true' className='bg-info size-1.5 rounded-full' />}
            {!isRead && <span className='sr-only'>Unread</span>}
            <span>{category}</span>
            <RelativeTime value={createdAt} />
          </span>
          <span className={cn('text-sm leading-snug wrap-anywhere', !isRead && 'font-semibold')}>
            {title}
          </span>
          {body && (
            <span className='text-muted-foreground text-sm leading-relaxed wrap-anywhere'>
              {body}
            </span>
          )}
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
            <Icons.check aria-hidden='true' />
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
