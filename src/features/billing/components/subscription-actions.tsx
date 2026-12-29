'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { userQueries } from '@/features/users/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { formatDay } from '@/lib/calendar-date';
import { planQueries, subscriptionMutations, subscriptionQueries } from '../api/queries';
import type { Subscription } from '../api/types';

export function SubscriptionActions({
  subscription: { id, user, plan, status, biller, periodEnd, invoiceManaged }
}: {
  subscription: Subscription;
}) {
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<'ENDING' | 'ENDED' | null>(null);
  const mutation = useMutation({
    ...subscriptionMutations.update(),
    onSuccess: (saved) => {
      if (saved.status === 'ENDED') toast.success(`${user.name}’s subscription ended`);
      else if (saved.status === 'ENDING')
        toast.success(`${user.name}’s subscription will end after this period`);
      else
        toast.success(
          invoiceManaged
            ? `Renewal invoices resumed for ${user.name}`
            : `${user.name}’s subscription will renew`
        );
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t change this subscription. Try again.')),
    onSettled: () => {
      setConfirm(null);
      void queryClient.invalidateQueries({ queryKey: subscriptionQueries.all() });
      void queryClient.invalidateQueries({ queryKey: userQueries.all() });
      void queryClient.invalidateQueries({ queryKey: planQueries.all() });
    }
  });

  if (!periodEnd || biller === 'STORE' || status === 'ENDED') return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant='ghost'
              size='icon-sm'
              aria-label={`Subscription actions for ${user.name}`}
              disabled={mutation.isPending}
            />
          }
        >
          <Icons.ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuGroup>
            {status === 'ENDING' && (
              <DropdownMenuItem onClick={() => mutation.mutate({ id, status: 'ACTIVE' })}>
                <Icons.renew /> {invoiceManaged ? 'Resume renewal invoices' : 'Resume renewal'}
              </DropdownMenuItem>
            )}
            {status === 'ACTIVE' && (
              <DropdownMenuItem onClick={() => setConfirm('ENDING')}>
                <Icons.calendar /> {invoiceManaged ? 'Stop renewal invoices' : 'Stop renewal'}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant='destructive' onClick={() => setConfirm('ENDED')}>
              <Icons.xCircle /> End access now
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm === 'ENDING'
            ? `Stop renewal for ${user.name}?`
            : `End ${user.name}’s subscription now?`
        }
        description={
          confirm === 'ENDING'
            ? invoiceManaged
              ? `They keep ${plan.name} until ${formatDay(periodEnd)}. Renewal invoices will be paused.`
              : `They keep ${plan.name} until ${formatDay(periodEnd)} and receive a final invoice then.`
            : `This revokes access to ${plan.name} immediately. Existing invoices stay on record.`
        }
        confirmLabel={
          confirm === 'ENDING'
            ? invoiceManaged
              ? 'Stop renewal invoices'
              : 'Stop renewal'
            : 'End subscription'
        }
        destructive
        loading={mutation.isPending}
        onConfirm={() => confirm && mutation.mutate({ id, status: confirm })}
      />
    </>
  );
}
