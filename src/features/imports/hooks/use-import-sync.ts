import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { contentQueries } from '@/features/book-content/api/queries';
import { bookQueries } from '@/features/books/api/queries';
import { notificationQueries } from '@/features/notifications/api/queries';
import type { BookImport } from '../api/types';

/** Refreshes the screens behind the panel each time the AI finishes a part of a book. */
export function useImportSync(imports: BookImport[] | undefined) {
  const queryClient = useQueryClient();
  const known = useRef<Map<string, string> | null>(null);

  useEffect(() => {
    if (!imports) return;
    const before = known.current;
    known.current = new Map(imports.map(({ id, status, stage }) => [id, `${status} ${stage}`]));
    if (!before) return;
    const changed = imports.filter(({ id }) => before.get(id) !== known.current?.get(id));
    if (changed.length === 0) return;

    for (const { book } of changed) {
      if (book) void queryClient.invalidateQueries({ queryKey: contentQueries.all(book.id) });
    }
    void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    if (changed.some(({ status }) => status === 'READY')) {
      void queryClient.invalidateQueries({ queryKey: notificationQueries.all() });
    }
  }, [imports, queryClient]);
}
