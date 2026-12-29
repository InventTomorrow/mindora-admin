'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { LoadingButton } from '@/components/ui/loading-button';
import { leavePage } from '@/components/unsaved-changes/store';
import { getErrorMessage } from '@/lib/api-error';
import { bookMutations, bookQueries } from '../api/queries';
import type { Book } from '../api/types';

export function ArchiveButton({ book }: { book: Book }) {
  return (
    <BookArchiveActions book={book}>
      {({ canArchive, canRestore, askToArchive, restore, restoring }) =>
        canRestore ? (
          <LoadingButton loading={restoring} onClick={restore}>
            <Icons.restore /> Restore
          </LoadingButton>
        ) : canArchive ? (
          <LoadingButton variant='outline' onClick={askToArchive}>
            <Icons.archive /> Archive
          </LoadingButton>
        ) : null
      }
    </BookArchiveActions>
  );
}

export function BookArchiveActions({
  book,
  onStatusChange,
  children
}: {
  book: Book;
  onStatusChange?: () => void;
  children: (actions: {
    canArchive: boolean;
    canRestore: boolean;
    askToArchive: () => void;
    restore: () => void;
    restoring: boolean;
  }) => ReactNode;
}) {
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);
  const settle = {
    onError: (error: Error) =>
      toast.error(getErrorMessage(error, `Couldn’t change ${book.title}. Try again.`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookQueries.all() })
  };
  const keep = (saved: Book) => {
    queryClient.setQueryData(bookQueries.detail(saved.id).queryKey, saved);
    onStatusChange?.();
  };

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
      toast.success(
        saved.status === 'DRAFT' ? `${saved.title} restored as a draft` : `${saved.title} restored`
      );
    }
  });

  const canRestore = book.status === 'ARCHIVED';
  const canArchive = !canRestore && book.status !== 'PUBLISHED' && book.status !== 'GENERATING';
  return (
    <>
      {children({
        canArchive,
        canRestore,
        askToArchive: () => leavePage(() => setIsAsking(true)),
        restore: () => restore.mutate(book.id),
        restoring: restore.isPending
      })}
      {isAsking && canArchive && (
        <ConfirmDialog
          open
          onOpenChange={setIsAsking}
          title={`Archive ${book.title}?`}
          description='The book leaves the library list. You can restore it from the Archived filter.'
          confirmLabel='Archive'
          loading={archive.isPending}
          onConfirm={() => archive.mutate(book.id)}
        />
      )}
    </>
  );
}
