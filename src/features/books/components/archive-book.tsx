'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { LoadingButton } from '@/components/ui/loading-button';
import { leavePage } from '@/components/unsaved-changes/store';
import { getErrorMessage } from '@/lib/api-error';
import { bookMutations, bookQueries } from '../api/queries';
import type { Book } from '../api/types';

export function ArchiveButton({ book }: { book: Book }) {
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);
  const settle = {
    onError: (error: Error) =>
      toast.error(getErrorMessage(error, `Couldn’t change ${book.title}. Try again.`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() })
  };
  const keep = (saved: Book) =>
    queryClient.setQueryData(bookQueries.detail(saved.id).queryKey, saved);

  const archive = useMutation({
    ...bookMutations.archive(),
    ...settle,
    onSuccess: (saved) => {
      keep(saved);
      setIsAsking(false);
      toast.success(`${saved.title} archived`);
    }
  });
  const restore = useMutation({
    ...bookMutations.restore(),
    ...settle,
    onSuccess: (saved) => {
      keep(saved);
      toast.success(`${saved.title} restored as a draft`);
    }
  });

  if (book.status === 'ARCHIVED') {
    return (
      <LoadingButton loading={restore.isPending} onClick={() => restore.mutate(book.id)}>
        <Icons.restore /> Restore
      </LoadingButton>
    );
  }
  // The server refuses these until the book is unpublished or the job ends
  if (book.status === 'PUBLISHED' || book.status === 'GENERATING') return null;

  return (
    <>
      <LoadingButton variant='outline' onClick={() => leavePage(() => setIsAsking(true))}>
        <Icons.archive /> Archive
      </LoadingButton>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={`Archive ${book.title}?`}
        description='It leaves the library list and can’t be edited or published. You can restore it at any time.'
        confirmLabel='Archive'
        loading={archive.isPending}
        onConfirm={() => archive.mutate(book.id)}
      />
    </>
  );
}
