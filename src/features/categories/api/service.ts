import { apiClient } from '@/lib/api-client';
import type { CategoryInput, CategoryOrder, CategoryUpdate } from '../schemas/category';
import type { Category, Tag } from './types';

const send = <T>(method: string, path: string, body?: unknown) =>
  apiClient<T>(`/admin${path}`, { method, body: body === undefined ? null : JSON.stringify(body) });

export const getCategories = () => apiClient<Category[]>('/admin/categories');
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
export const createTag = (name: string) => send<Tag>('POST', '/tags', { name });
export const renameTag = ({ id, name }: { id: string; name: string }) =>
  send<Tag>('PATCH', `/tags/${id}`, { name });
export const deleteTag = (id: string) => send<void>('DELETE', `/tags/${id}`);
