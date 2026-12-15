import { queryOptions } from '@tanstack/react-query';
import type { SectionName } from '../schemas/content';
import { getOverview, getSection } from './service';

export const contentQueries = {
  all: (bookId: string) => ['book-content', bookId] as const,
  overview: (bookId: string) =>
    queryOptions({
      queryKey: [...contentQueries.all(bookId), 'overview'] as const,
      queryFn: ({ signal }) => getOverview(bookId, signal)
    }),
  section: <S extends SectionName>(bookId: string, section: S) =>
    queryOptions({
      queryKey: [...contentQueries.all(bookId), 'section', section] as const,
      queryFn: ({ signal }) => getSection(bookId, section, signal)
    })
};
