import 'server-only';
import { toSearchParams } from '@/lib/api-client';
import type { Paginated } from '@/lib/api-types';
import { backendFetch } from '@/lib/server/backend';
import { CATEGORY_PAGE_SIZE, TAG_PAGE_SIZE, type Category, type Tag } from './types';

export const getCategories = () => backendFetch<Category[]>('/admin/categories');
export const getTags = () => backendFetch<Tag[]>('/admin/tags');

export const getCategoryPage = (page: number) =>
  backendFetch<Paginated<Category>>(
    `/admin/categories?${toSearchParams({ page, pageSize: CATEGORY_PAGE_SIZE })}`
  );

export const getTagPage = (page: number, q: string) =>
  backendFetch<Paginated<Tag>>(
    `/admin/tags?${toSearchParams({ page, pageSize: TAG_PAGE_SIZE, q })}`
  );
