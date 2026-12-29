'use client';

import { bookPath } from '@/lib/catalog-paths';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import type { Book } from '../api/types';
import { BookArchiveActions } from './archive-book';

export function BookRowActions({
  book,
  canManage,
  onStatusChange
}: {
  book: Book;
  canManage: boolean;
  onStatusChange: () => void;
}) {
  const href = bookPath(book);
  const canEdit = canManage && book.status !== 'ARCHIVED';

  return (
    <BookArchiveActions book={book} onStatusChange={onStatusChange}>
      {({ canArchive, canRestore, askToArchive, restore, restoring }) => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant='ghost' size='icon' aria-label={`Actions for ${book.title}`} />}
          >
            <Icons.ellipsis aria-hidden='true' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end'>
            <DropdownMenuItem render={<Link href={href} />}>
              {canEdit ? <Icons.edit /> : <Icons.book />}
              {canEdit ? 'Edit details' : 'View details'}
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href={`${href}/reader-preview`} />}>
              <Icons.eye /> Reader preview
            </DropdownMenuItem>
            {canManage && (canArchive || canRestore) && <DropdownMenuSeparator />}
            {canManage && canArchive && (
              <DropdownMenuItem variant='destructive' onClick={askToArchive}>
                <Icons.archive /> Archive
              </DropdownMenuItem>
            )}
            {canManage && canRestore && (
              <DropdownMenuItem onClick={restore} disabled={restoring}>
                <Icons.restore /> Restore
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </BookArchiveActions>
  );
}
