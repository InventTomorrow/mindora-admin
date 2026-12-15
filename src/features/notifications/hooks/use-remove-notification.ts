'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api-error';
import { notificationMutations, notificationQueries } from '../api/queries';

export function useRemoveNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    ...notificationMutations.remove(),
    onSuccess: () => toast.success('Notification removed'),
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t remove that notification. Try again.')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationQueries.all() })
  });
}
