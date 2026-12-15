'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { useCan } from '@/features/auth/components/staff-provider';
import { bookQueries } from '@/features/books/api/queries';
import type { Permission } from '@/lib/permissions';

/** Whether this person can edit a part of the book now, and if not, why. */
export function useContentAccess(bookId: string, permission: Permission = 'books.manage') {
  const { data: book } = useSuspenseQuery(bookQueries.detail(bookId));
  const isAllowed = useCan(permission);
  const lockedReason =
    book.status === 'ARCHIVED'
      ? 'This book is archived. Restore it to make changes.'
      : book.status === 'GENERATING'
        ? 'Content is being generated for this book. You can edit it when that finishes.'
        : isAllowed
          ? null
          : 'You can look but not edit. Content Editors and Super Admins write this part.';
  return { book, canEdit: lockedReason === null, lockedReason };
}
