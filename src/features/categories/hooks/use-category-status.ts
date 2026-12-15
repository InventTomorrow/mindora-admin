'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api-error';
import { categoryMutations, categoryQueries } from '../api/queries';
import type { CategoryStatus } from '../api/types';

const DONE: Record<CategoryStatus, string> = {
  ACTIVE: 'is showing in the app',
  INACTIVE: 'is hidden from the app',
  ARCHIVED: 'archived'
};

export function useCategoryStatus({ onDone }: { onDone?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    ...categoryMutations.update(),
    onSuccess: ({ name, status, visibleInApp }) => {
      onDone?.();
      if (status === 'ACTIVE' && !visibleInApp) {
        toast.warning(`${name} stays hidden until its parent category is shown`);
      } else {
        toast.success(`${name} ${DONE[status]}`);
      }
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t change this category. Try again.')),
    onSettled: () => queryClient.invalidateQueries({ queryKey: categoryQueries.all() })
  });
}
