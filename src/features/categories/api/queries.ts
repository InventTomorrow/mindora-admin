import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createCategory,
  createTag,
  deleteCategory,
  deleteTag,
  getCategories,
  getCategoryPage,
  getTagPage,
  getTags,
  reassignCategory,
  renameTag,
  updateCategory
} from './service';

export const categoryQueries = {
  all: () => ['categories'] as const,
  list: () =>
    queryOptions({
      queryKey: [...categoryQueries.all(), 'list'] as const,
      queryFn: getCategories
    }),
  page: (page: number) =>
    queryOptions({
      queryKey: [...categoryQueries.all(), 'page', page] as const,
      queryFn: ({ signal }) => getCategoryPage(page, signal)
    })
};

export const tagQueries = {
  all: () => ['tags'] as const,
  list: () => queryOptions({ queryKey: [...tagQueries.all(), 'list'] as const, queryFn: getTags }),
  page: (page: number, search: string) =>
    queryOptions({
      queryKey: [...tagQueries.all(), 'page', page, search] as const,
      queryFn: ({ signal }) => getTagPage(page, search, signal)
    })
};

export const categoryMutations = {
  create: () => mutationOptions({ mutationFn: createCategory }),
  update: () => mutationOptions({ mutationFn: updateCategory }),
  reassign: () => mutationOptions({ mutationFn: reassignCategory }),
  remove: () => mutationOptions({ mutationFn: deleteCategory })
};

export const tagMutations = {
  create: () => mutationOptions({ mutationFn: createTag }),
  rename: () => mutationOptions({ mutationFn: renameTag }),
  remove: () => mutationOptions({ mutationFn: deleteTag })
};
