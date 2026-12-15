import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  createCategory,
  createTag,
  deleteCategory,
  deleteTag,
  getCategories,
  getTags,
  reassignCategory,
  renameTag,
  reorderCategories,
  updateCategory
} from './service';

export const categoryQueries = {
  all: () => ['categories'] as const,
  list: () =>
    queryOptions({
      queryKey: [...categoryQueries.all(), 'list'] as const,
      queryFn: getCategories
    })
};

export const tagQueries = {
  all: () => ['tags'] as const,
  list: () => queryOptions({ queryKey: [...tagQueries.all(), 'list'] as const, queryFn: getTags })
};

export const categoryMutations = {
  create: () => mutationOptions({ mutationFn: createCategory }),
  update: () => mutationOptions({ mutationFn: updateCategory }),
  reorder: () => mutationOptions({ mutationFn: reorderCategories }),
  reassign: () => mutationOptions({ mutationFn: reassignCategory }),
  remove: () => mutationOptions({ mutationFn: deleteCategory })
};

export const tagMutations = {
  create: () => mutationOptions({ mutationFn: createTag }),
  rename: () => mutationOptions({ mutationFn: renameTag }),
  remove: () => mutationOptions({ mutationFn: deleteTag })
};
