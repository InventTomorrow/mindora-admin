'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { Textarea } from '@/components/ui/textarea';
import { getErrorMessage } from '@/lib/api-error';
import { reviewMutations, reviewQueries } from '../api/queries';
import type { Review } from '../api/types';

export function ModerateReview({ review }: { review: Review }) {
  const queryClient = useQueryClient();
  const reasonId = useId();
  const [isAsking, setIsAsking] = useState(false);
  const [reason, setReason] = useState('');
  const isHidden = review.status === 'HIDDEN';
  const moderate = useMutation({
    ...reviewMutations.moderate(),
    onSuccess: ({ status }) => {
      setIsAsking(false);
      setReason('');
      toast.success(status === 'HIDDEN' ? 'Review hidden' : 'Review shown again');
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t change this review. Try again.')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: reviewQueries.all() })
  });

  return (
    <>
      {/* One button whichever way it goes, so it keeps the focus after the change */}
      <LoadingButton
        variant='outline'
        size='sm'
        aria-label={`${isHidden ? 'Show' : 'Hide'} ${review.user.name}’s review`}
        loading={moderate.isPending && !isAsking}
        onClick={() =>
          isHidden ? moderate.mutate({ id: review.id, status: 'VISIBLE' }) : setIsAsking(true)
        }
      >
        {isHidden ? 'Show' : 'Hide'}
      </LoadingButton>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={`Hide ${review.user.name}’s review?`}
        description='Readers stop seeing it, and its stars leave the book’s average. You can show it again.'
        confirmLabel='Hide review'
        loading={moderate.isPending}
        onConfirm={() => moderate.mutate({ id: review.id, status: 'HIDDEN', reason })}
      >
        <Field>
          <FieldLabel htmlFor={reasonId}>Reason</FieldLabel>
          <Textarea
            id={reasonId}
            placeholder='What prompted this moderation action?'
            rows={2}
            maxLength={500}
            value={reason}
            aria-describedby={`${reasonId}-help`}
            onChange={(e) => setReason(e.target.value)}
          />
          <FieldDescription id={`${reasonId}-help`}>
            Optional. Only dashboard users can see it.
          </FieldDescription>
        </Field>
      </ConfirmDialog>
    </>
  );
}
