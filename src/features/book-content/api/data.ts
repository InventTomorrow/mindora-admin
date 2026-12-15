import 'server-only';
import { backendFetch } from '@/lib/server/backend';
import type { SectionName } from '../schemas/content';
import type { ContentOverview, ContentSection } from './types';

const path = (bookId: string) => `/admin/books/${encodeURIComponent(bookId)}/content`;

export const getOverview = (bookId: string) => backendFetch<ContentOverview>(path(bookId));

export const getSection = <S extends SectionName>(bookId: string, section: S) =>
  backendFetch<ContentSection<S>>(`${path(bookId)}/${section}`);
