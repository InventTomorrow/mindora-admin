'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { getErrorMessage } from '@/lib/api-error';
import { userMutations, userQueries } from '../api/queries';
import type { User } from '../api/types';

/** Says what an unverified email stops, and offers both ways to fix it. */
export function EmailUnverified({ user }: { user: User }) {
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);
  const verify = useMutation({
    ...userMutations.verifyEmail(),
    onSuccess: () => toast.success(`${user.email} is verified`),
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t verify this email. Try again.')),
    onSettled: () => {
      setIsAsking(false);
      return queryClient.invalidateQueries({ queryKey: userQueries.all() });
    }
  });
  const send = useMutation({
    ...userMutations.sendVerification(),
    onSuccess: (result: { delivery: 'QUEUED' } | undefined) => {
      toast.success(
        result?.delivery === 'QUEUED'
          ? `Verification email queued for ${user.email}`
          : `Link sent to ${user.email}`
      );
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t send the link. Try again.'))
  });

  return (
    <Alert>
      <Icons.warning />
      <AlertTitle>Email not verified</AlertTitle>
      <AlertDescription>
        <p>{user.name} hasn’t verified this address yet.</p>
        <div className='mt-2 flex flex-wrap gap-2'>
          <LoadingButton
            variant='outline'
            size='sm'
            loading={send.isPending}
            onClick={() => send.mutate(user.id)}
          >
            Send the link again
          </LoadingButton>
          <Button variant='outline' size='sm' onClick={() => setIsAsking(true)}>
            Mark as verified
          </Button>
        </div>
      </AlertDescription>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={`Mark ${user.email} as verified?`}
        description={`Do this only if you know the address belongs to ${user.name}. Password links and invoices go to it.`}
        confirmLabel='Mark as verified'
        loading={verify.isPending}
        onConfirm={() => verify.mutate(user.id)}
      />
    </Alert>
  );
}
