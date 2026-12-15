'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api-error';
import { notificationMutations, notificationQueries } from '../api/queries';

/** Marks the given notifications as read, or all of them when none are given. */
export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    ...notificationMutations.markRead(),
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t mark that as read. Try again.')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationQueries.all() })
  });
}
