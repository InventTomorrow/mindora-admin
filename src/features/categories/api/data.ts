import 'server-only';
import { backendFetch } from '@/lib/server/backend';
import type { Category, Tag } from './types';

export const getCategories = () => backendFetch<Category[]>('/admin/categories');
export const getTags = () => backendFetch<Tag[]>('/admin/tags');
