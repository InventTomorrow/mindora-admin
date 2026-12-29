import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createAuthor,
  deleteAuthor,
  getAuthor,
  getAuthorOptions,
  getAuthors,
  getNationalities,
  updateAuthor
} from './service';
import type { AuthorFilters } from './types';

export const authorQueries = {
  all: () => ['authors'] as const,
  list: (filters: AuthorFilters) =>
    queryOptions({
      queryKey: [...authorQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getAuthors(filters, signal)
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...authorQueries.all(), 'detail', id] as const,
      queryFn: () => getAuthor(id)
    }),
  /** Every author's ID and name, for the picker in the book form. */
  options: () =>
    queryOptions({
      queryKey: [...authorQueries.all(), 'options'] as const,
      queryFn: getAuthorOptions
    }),
  nationalities: () =>
    queryOptions({
      queryKey: [...authorQueries.all(), 'nationalities'] as const,
      queryFn: getNationalities
    })
};

export const authorMutations = {
  create: () => mutationOptions({ mutationFn: createAuthor }),
  update: () => mutationOptions({ mutationFn: updateAuthor }),
  remove: () => mutationOptions({ mutationFn: deleteAuthor })
};
