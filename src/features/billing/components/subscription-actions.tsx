'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { userQueries } from '@/features/users/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { formatDay } from '@/lib/calendar-date';
import { subscriptionMutations, subscriptionQueries } from '../api/queries';
import type { Subscription } from '../api/types';

/** Stops a subscription at the end of its period, or lets it carry on after all. */
export function SubscriptionActions({
  subscription: { id, user, plan, status, biller, periodEnd }
}: {
  subscription: Subscription;
}) {
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);
  const mutation = useMutation({
    ...subscriptionMutations.update(),
    onSuccess: (saved) =>
      toast.success(
        saved.status === 'ENDING' && periodEnd
          ? `${user.name}’s subscription ends on ${formatDay(periodEnd)}`
          : `${user.name}’s subscription carries on`
      ),
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t change this subscription. Try again.')),
    onSettled: () => {
      setIsAsking(false);
      void queryClient.invalidateQueries({ queryKey: subscriptionQueries.all() });
      void queryClient.invalidateQueries({ queryKey: userQueries.all() });
    }
  });

  // Apple and Google only let the subscriber change theirs
  if (!periodEnd || biller === 'STORE' || status === 'ENDED') return null;

  if (status === 'ENDING') {
    return (
      <LoadingButton
        variant='outline'
        size='sm'
        loading={mutation.isPending}
        aria-label={`Keep ${user.name}’s subscription`}
        onClick={() => mutation.mutate({ id, status: 'ACTIVE' })}
      >
        Keep
      </LoadingButton>
    );
  }

  return (
    <>
      <Button
        variant='outline'
        size='sm'
        aria-label={`Cancel ${user.name}’s subscription`}
        onClick={() => setIsAsking(true)}
      >
        Cancel
      </Button>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={`Cancel ${user.name}’s subscription?`}
        description={`They keep ${plan.name} until ${formatDay(periodEnd)} and get one last invoice then. You can undo this until that day.`}
        confirmLabel='Cancel subscription'
        cancelLabel='Back'
        destructive
        loading={mutation.isPending}
        onConfirm={() => mutation.mutate({ id, status: 'ENDING' })}
      />
    </>
  );
}
