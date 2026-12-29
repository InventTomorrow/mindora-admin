'use client';

import { bookPath } from '@/lib/catalog-paths';
import { Icons } from '@/components/icons';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { hasErrorCode } from '@/lib/api-error';
import { joinNames } from '@/lib/api-types';
import type { DuplicateMatch } from '../api/types';

/** The books a save may be duplicating, when that is why it was refused. */
export const getDuplicates = (error: unknown) =>
  hasErrorCode(error, 'DUPLICATE_BOOK') ? (error.details as DuplicateMatch[]) : null;

export function DuplicateDialog({
  matches,
  confirmLabel,
  loading,
  onConfirm,
  onClose
}: {
  matches: DuplicateMatch[] | null;
  confirmLabel: string;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <ConfirmDialog
      open={matches !== null}
      onOpenChange={(open) => !open && onClose()}
      title='This book may already be in the library'
      description='Check the book below first. If yours is a different edition, go back and fill in its edition.'
      confirmLabel={confirmLabel}
      cancelLabel='Go back'
      loading={loading}
      onConfirm={onConfirm}
    >
      <ul className='flex flex-col gap-2'>
        {matches?.map((match) => (
          <li key={match.id} className='flex items-center gap-3 rounded-lg border p-3 text-sm'>
            <div className='min-w-0 flex-1'>
              <p className='truncate font-medium'>{match.title}</p>
              <p className='text-muted-foreground'>
                {joinNames(match.authors)}
                {match.edition && `, ${match.edition}`}
              </p>
              <p className='text-muted-foreground'>
                {match.reason === 'ISBN' ? 'Same ISBN' : 'Same title, authors and edition'}
              </p>
            </div>
            <a
              href={bookPath(match)}
              target='_blank'
              rel='noreferrer'
              className='inline-flex items-center gap-1 font-medium underline underline-offset-4'
            >
              Open
              <span className='sr-only'>{match.title} in a new tab</span>
              <Icons.externalLink aria-hidden='true' className='size-4' />
            </a>
          </li>
        ))}
      </ul>
    </ConfirmDialog>
  );
}
