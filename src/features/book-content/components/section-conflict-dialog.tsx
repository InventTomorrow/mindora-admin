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
import type { NamedRef } from '@/lib/api-types';

/** Someone else saved this part of the book first. Nobody's work goes without a choice. */
export function SectionConflictDialog({
  what,
  theirs,
  loading,
  onKeepEditing,
  onUseTheirs,
  onSaveMine
}: {
  /** "the visual summary" */
  what: string;
  theirs: { updatedAt: string | null; updatedBy: NamedRef | null };
  loading: boolean;
  onKeepEditing: () => void;
  onUseTheirs: () => void;
  onSaveMine: () => void;
}) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onKeepEditing()}>
      <AlertDialogContent className='sm:max-w-lg'>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {theirs.updatedBy?.name ?? 'Someone else'} saved {what} first
          </AlertDialogTitle>
          <AlertDialogDescription>
            {theirs.updatedAt && (
              <>
                They saved it <RelativeTime value={theirs.updatedAt} />.{' '}
              </>
            )}
            Saving yours replaces theirs. Discard yours to see what they changed.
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
            Replace with mine
          </LoadingButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
