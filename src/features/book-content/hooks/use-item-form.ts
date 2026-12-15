'use client';

import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';
import { toast } from 'sonner';

/**
 * Saves one item from its sheet, then closes the sheet or clears it for the next one.
 * Spread `formProps` on ItemForm and call `save` from the form's `onSubmit`.
 */
export function useItemForm<T>({
  noun,
  isNew,
  onSave,
  onDone,
  submit,
  reset
}: {
  noun: string;
  isNew: boolean;
  onSave: (item: T) => Promise<void>;
  onDone: () => void;
  /** Both read the form when they run, so they can be given before it exists. */
  submit: () => Promise<void>;
  reset: () => void;
}) {
  const addAnother = useRef(false);
  const mutation = useMutation({
    mutationFn: onSave,
    onSuccess: () => {
      toast.success(isNew ? `${noun[0].toUpperCase()}${noun.slice(1)} added` : 'Changes saved');
      if (!addAnother.current) return onDone();
      reset();
      // The new form is drawn on the next frame
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('[role="dialog"] form :is(textarea, input)')?.focus()
      );
    }
  });

  return {
    save: (item: T) => mutation.mutateAsync(item).catch(() => undefined),
    formProps: {
      noun,
      isNew,
      error: mutation.error,
      isSaving: mutation.isPending,
      onSubmit: (another: boolean) => {
        addAnother.current = another;
        void submit();
      }
    }
  };
}
