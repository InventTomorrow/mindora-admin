'use client';

import { useEffect } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import type { Paginated } from '@/lib/api-types';

export type ChangeTaxonomyPage = (page: number, options: { history: 'push' | 'replace' }) => void;

export function TaxonomyPagination({
  result,
  label,
  pending,
  disabled,
  onPageChange
}: {
  result: Omit<Paginated<unknown>, 'items'> | undefined;
  label: string;
  pending: boolean;
  disabled?: boolean;
  onPageChange: ChangeTaxonomyPage;
}) {
  const { page = 1, pages = 0, pageSize = 0, total = 0 } = result ?? {};
  const lastPage = Math.max(1, pages);

  useEffect(() => {
    if (!pending && page > lastPage) onPageChange(lastPage, { history: 'replace' });
  }, [lastPage, onPageChange, page, pending]);

  if (total === 0 || page > lastPage) return null;

  const previous = pending || disabled || page <= 1;
  const next = pending || disabled || page >= lastPage;
  const first = (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label={`${label} pagination`}
      className='flex flex-wrap items-center justify-between gap-2'
    >
      <p role='status' className='text-muted-foreground text-sm tabular-nums'>
        {pending ? `Loading ${label}…` : `${first}–${last} of ${total} ${label}`}
      </p>
      {pages > 1 && (
        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            aria-disabled={previous}
            className='aria-disabled:opacity-50'
            onClick={() => !previous && onPageChange(page - 1, { history: 'push' })}
          >
            <Icons.chevronLeft data-icon='inline-start' /> Previous
          </Button>
          <Button
            variant='outline'
            aria-disabled={next}
            className='aria-disabled:opacity-50'
            onClick={() => !next && onPageChange(page + 1, { history: 'push' })}
          >
            Next <Icons.chevronRight data-icon='inline-end' />
          </Button>
        </div>
      )}
    </nav>
  );
}
