'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/lib/api-error';
import { userMutations, userQueries } from '../api/queries';
import type { UserDetail } from '../api/types';

export function SuspendButton({ user }: { user: UserDetail }) {
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);
  const [reason, setReason] = useState('');
  const mutation = useMutation({
    ...userMutations.setSuspension(),
    onSuccess: (saved) => {
      queryClient.setQueryData(userQueries.detail(saved.id).queryKey, saved);
      setIsAsking(false);
      setReason('');
      toast.success(
        saved.suspension ? `${saved.name} suspended` : `${saved.name} can use the app again`
      );
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, `Couldn’t change ${user.name}’s access. Try again.`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: userQueries.all() })
  });

  if (user.suspension) {
    return (
      <LoadingButton
        variant='outline'
        loading={mutation.isPending}
        onClick={() => mutation.mutate({ id: user.id, suspended: false, reason: null })}
      >
        <Icons.restore /> End suspension
      </LoadingButton>
    );
  }

  return (
    <>
      <LoadingButton variant='outline' onClick={() => setIsAsking(true)}>
        <Icons.circleX /> Suspend
      </LoadingButton>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={`Suspend ${user.name}?`}
        description='They’re signed out of the app and can’t sign in until you end the suspension. Their subscription and invoices don’t change.'
        confirmLabel='Suspend'
        destructive
        loading={mutation.isPending}
        onConfirm={() =>
          mutation.mutate({ id: user.id, suspended: true, reason: reason.trim() || null })
        }
      >
        <Field>
          <FieldLabel htmlFor='suspend-reason'>Reason</FieldLabel>
          <Textarea
            id='suspend-reason'
            placeholder='What prompted the suspension?'
            value={reason}
            maxLength={500}
            rows={3}
            aria-describedby='suspend-reason-help'
            onChange={(event) => setReason(event.target.value)}
          />
          <FieldDescription id='suspend-reason-help'>
            Optional. Only dashboard users can see it.
          </FieldDescription>
        </Field>
      </ConfirmDialog>
    </>
  );
}
