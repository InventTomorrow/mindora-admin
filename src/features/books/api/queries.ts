import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  archiveBook,
  bulkUpdateBooks,
  createBook,
  getBook,
  getBookOptions,
  getBooks,
  restoreBook,
  suggestTaxonomy,
  updateBook
} from './service';
import type { BookFilters } from './types';

export const bookQueries = {
  all: () => ['books'] as const,
  list: (filters: BookFilters) =>
    queryOptions({
      queryKey: [...bookQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getBooks(filters, signal)
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...bookQueries.all(), 'detail', id] as const,
      queryFn: () => getBook(id)
    }),
  options: () =>
    queryOptions({
      queryKey: [...bookQueries.all(), 'options'] as const,
      queryFn: getBookOptions
    })
};

export const bookMutations = {
  create: () => mutationOptions({ mutationFn: createBook }),
  update: () => mutationOptions({ mutationFn: updateBook }),
  bulkUpdate: () => mutationOptions({ mutationFn: bulkUpdateBooks }),
  archive: () => mutationOptions({ mutationFn: archiveBook }),
  restore: () => mutationOptions({ mutationFn: restoreBook }),
  suggestTaxonomy: () => mutationOptions({ mutationFn: suggestTaxonomy })
};
