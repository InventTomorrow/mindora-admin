'use client';

import { RelativeTime } from '@/components/relative-time';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import type { Book } from '../api/types';
import type { BookFormValues } from '../schemas/book';
import { getChangedFields, listFields, toFormValues } from '../utils/book-values';

/** Someone else saved first. Says what they changed, and never drops anyone's work silently. */
export function ConflictDialog({
  base,
  mine,
  theirs,
  loading,
  onKeepEditing,
  onUseTheirs,
  onSaveMine
}: {
  base: Book;
  mine: BookFormValues;
  theirs: Book;
  loading: boolean;
  onKeepEditing: () => void;
  onUseTheirs: () => void;
  onSaveMine: () => void;
}) {
  const before = toFormValues(base);
  const theirFields = getChangedFields(before, toFormValues(theirs));
  const clashes = getChangedFields(before, mine).filter((field) => theirFields.includes(field));

  return (
    <AlertDialog open onOpenChange={(open) => !open && onKeepEditing()}>
      <AlertDialogContent className='sm:max-w-lg'>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {theirs.updatedBy?.name ?? 'Someone else'} saved this book first
          </AlertDialogTitle>
          <AlertDialogDescription>
            They saved it <RelativeTime value={theirs.updatedAt} />
            {theirFields.length > 0 && ` and changed the ${listFields(theirFields)}`}.{' '}
            {clashes.length > 0
              ? `You both changed the ${listFields(clashes)}: saving yours replaces theirs.`
              : 'Your changes don’t overlap, so you can save yours and keep theirs.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant='ghost' disabled={loading}>
            Keep editing
          </AlertDialogCancel>
          <Button variant='outline' disabled={loading} onClick={onUseTheirs}>
            Discard mine
          </Button>
          <LoadingButton loading={loading} onClick={onSaveMine}>
            Save my changes
          </LoadingButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
