'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldLabel } from '@/components/ui/field';
import { contentQueries } from '@/features/book-content/api/queries';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { bookMutations, bookQueries } from '../api/queries';
import type { publishBook } from '../api/service';
import type { Book } from '../api/types';

export function PublishBookButton({ book, disabled }: { book: Book; disabled: boolean }) {
  const [snapshot, setSnapshot] = useState<Parameters<typeof publishBook>[0] | null>(null);
  const [confirmRights, setConfirmRights] = useState(false);
  const rightsId = useId();
  const needsRights = !book.readiness.some(({ key, ready }) => key === 'RIGHTS' && ready);
  const client = useQueryClient();
  const publish = useMutation({
    ...bookMutations.publish(),
    onSuccess: (saved) => {
      client.setQueryData(bookQueries.detail(book.id).queryKey, saved);
      void client.invalidateQueries({ queryKey: [...bookQueries.all(), 'list'] });
      void client.invalidateQueries({ queryKey: contentQueries.all(book.id) });
      setSnapshot(null);
      toast.success(`${saved.title} published`);
    },
    onError: (error) => {
      setSnapshot(null);
      if (hasErrorCode(error, 'REVISION_CONFLICT')) {
        void client.invalidateQueries({ queryKey: bookQueries.detail(book.id).queryKey });
        toast.error('This book changed. Review the latest version before publishing.');
        return;
      }
      if (hasErrorCode(error, 'APPROVAL_REQUIRES_RIGHTS')) {
        toast.error('Confirm your publishing rights in the Publish dialog and try again.');
        return;
      }
      toast.error(
        getErrorMessage(
          error,
          'Couldn’t publish this book. Refresh to check the status before trying again.'
        )
      );
    }
  });

  const version = book.latestVersion;
  if (
    !version ||
    !['DRAFT', 'REVIEW', 'APPROVED'].includes(version.status) ||
    book.status === 'ARCHIVED' ||
    book.status === 'GENERATING'
  )
    return null;

  return (
    <>
      <Button
        type='button'
        variant='outline'
        size='lg'
        className='cursor-pointer'
        disabled={disabled || publish.isPending}
        onClick={() => {
          setConfirmRights(false);
          setSnapshot({
            id: book.id,
            revision: book.revision,
            versionId: version.id,
            updatedAt: version.updatedAt
          });
        }}
      >
        <Icons.rocket aria-hidden='true' data-icon='inline-start' />
        Publish
      </Button>
      <ConfirmDialog
        open={snapshot !== null}
        onOpenChange={(open) => {
          if (!open && !publish.isPending) setSnapshot(null);
        }}
        title={`Publish ${book.title}?`}
        description={
          book.status === 'PUBLISHED'
            ? 'Readers will see this saved version in the app.'
            : 'This saved version will become available in the reader app.'
        }
        confirmLabel='Publish book'
        actionClassName='cursor-pointer'
        loading={publish.isPending}
        confirmDisabled={disabled || (needsRights && !confirmRights)}
        onConfirm={() => {
          if (snapshot && !disabled && (!needsRights || confirmRights)) {
            publish.mutate({
              ...snapshot,
              ...(needsRights && confirmRights && { confirmRights: true })
            });
          }
        }}
      >
        {needsRights && (
          <Field orientation='horizontal'>
            <Checkbox
              id={rightsId}
              checked={confirmRights}
              onCheckedChange={setConfirmRights}
              disabled={publish.isPending}
            />
            <FieldLabel htmlFor={rightsId}>
              I confirm I have the rights to publish this version in Mindora.
            </FieldLabel>
          </Field>
        )}
      </ConfirmDialog>
    </>
  );
}
