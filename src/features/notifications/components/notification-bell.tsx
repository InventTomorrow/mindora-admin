'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { notificationQueries } from '../api/queries';
import { NotificationPanel } from './notification-panel';

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  // The panel explains a failed request; here it only means there's no number to show
  const { data } = useQuery(notificationQueries.unreadCount());
  const count = data?.count ?? 0;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <PopoverTrigger
              render={
                <Button
                  variant='ghost'
                  size='icon'
                  className='text-muted-foreground hover:text-foreground relative'
                />
              }
            />
          }
        >
          <Icons.notification />
          <span className='sr-only'>Notifications{count > 0 && `, ${count} unread`}</span>
          {count > 0 && (
            <span
              aria-hidden='true'
              className='bg-primary text-primary-foreground absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.6875rem] font-semibold tabular-nums'
            >
              {count > 99 ? '99+' : count}
            </span>
          )}
        </TooltipTrigger>
        <TooltipContent>Notifications</TooltipContent>
      </Tooltip>
      <PopoverContent align='end' className='w-[min(25rem,calc(100vw-1.5rem))] gap-0 p-0 text-base'>
        <NotificationPanel onClose={() => setIsOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
