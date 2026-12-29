import { apiClient, toSearchParams } from '@/lib/api-client';
import type { Paginated } from '@/lib/api-types';
import type { CategoryInput, CategoryOrder, CategoryUpdate } from '../schemas/category';
import { CATEGORY_PAGE_SIZE, TAG_PAGE_SIZE, type Category, type Tag } from './types';

const send = <T>(method: string, path: string, body?: unknown) =>
  apiClient<T>(`/admin${path}`, { method, body: body === undefined ? null : JSON.stringify(body) });

export const getCategories = () => apiClient<Category[]>('/admin/categories');
export const getCategoryPage = (page: number, signal?: AbortSignal) =>
  apiClient<Paginated<Category>>(
    `/admin/categories?${toSearchParams({ page, pageSize: CATEGORY_PAGE_SIZE })}`,
    { signal }
  );
export const createCategory = (input: CategoryInput) =>
  send<Category>('POST', '/categories', input);
export const updateCategory = ({ id, change }: { id: string; change: CategoryUpdate }) =>
  send<Category>('PATCH', `/categories/${id}`, change);
export const reorderCategories = (order: CategoryOrder) =>
  send<void>('PUT', '/categories/order', order);
export const reassignCategory = ({ id, toCategoryId }: { id: string; toCategoryId: string }) =>
  send<Category>('POST', `/categories/${id}/reassign`, { toCategoryId });
export const deleteCategory = (id: string) => send<void>('DELETE', `/categories/${id}`);

export const getTags = () => apiClient<Tag[]>('/admin/tags');
export const getTagPage = (page: number, q: string, signal?: AbortSignal) =>
  apiClient<Paginated<Tag>>(`/admin/tags?${toSearchParams({ page, pageSize: TAG_PAGE_SIZE, q })}`, {
    signal
  });
export const createTag = (name: string) => send<Tag>('POST', '/tags', { name });
export const renameTag = ({ id, name }: { id: string; name: string }) =>
  send<Tag>('PATCH', `/tags/${id}`, { name });
export const deleteTag = (id: string) => send<void>('DELETE', `/tags/${id}`);
