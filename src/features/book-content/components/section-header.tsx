'use client';

import type { ReactNode } from 'react';
import { Icons } from '@/components/icons';
import { RelativeTime } from '@/components/relative-time';
import { Alert, AlertTitle } from '@/components/ui/alert';
import type { Book } from '@/features/books/api/types';
import type { NamedRef } from '@/lib/api-types';

/** What this part of the book is for, who saved it last, and what stops this person editing it. */
export function SectionHeader({
  title,
  description,
  saved,
  book,
  lockedReason,
  action
}: {
  title: string;
  description: string;
  saved: { updatedAt: string | null; updatedBy: NamedRef | null };
  book: Book;
  lockedReason: string | null;
  action?: ReactNode;
}) {
  return (
    <header className='mb-5 flex flex-col gap-4'>
      <div className='flex flex-wrap items-start justify-between gap-x-4 gap-y-3'>
        <div className='max-w-prose'>
          <h2 className='text-lg font-semibold'>{title}</h2>
          <p className='text-muted-foreground text-sm'>{description}</p>
          {saved.updatedAt && (
            <p className='text-muted-foreground mt-1 text-sm'>
              Last saved <RelativeTime value={saved.updatedAt} />
              {saved.updatedBy && ` by ${saved.updatedBy.name}`}
            </p>
          )}
        </div>
        {action && <div className='flex flex-wrap gap-2'>{action}</div>}
      </div>
      {lockedReason ? (
        <Alert>
          <Icons.lock />
          <AlertTitle>{lockedReason}</AlertTitle>
        </Alert>
      ) : (
        book.status === 'PUBLISHED' && (
          <Alert>
            <Icons.info />
            <AlertTitle>
              This book is published. Changes here are saved as a draft, and readers keep the
              published version until you publish again.
            </AlertTitle>
          </Alert>
        )
      )}
    </header>
  );
}
