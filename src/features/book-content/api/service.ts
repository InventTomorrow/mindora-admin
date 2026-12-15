import { apiClient } from '@/lib/api-client';
import type { SectionName, SectionValues } from '../schemas/content';
import type { ContentOverview, ContentSection } from './types';

const path = (bookId: string) => `/admin/books/${encodeURIComponent(bookId)}/content`;

export const getOverview = (bookId: string, signal?: AbortSignal) =>
  apiClient<ContentOverview>(path(bookId), { signal });

export const getSection = <S extends SectionName>(
  bookId: string,
  section: S,
  signal?: AbortSignal
) => apiClient<ContentSection<S>>(`${path(bookId)}/${section}`, { signal });

/** Refused with REVISION_CONFLICT when someone else saved this part after `revision`. */
export const saveSection = <S extends SectionName>(
  bookId: string,
  section: S,
  input: { value: SectionValues[S]; revision: number }
) =>
  apiClient<ContentSection<S>>(`${path(bookId)}/${section}`, {
    method: 'PUT',
    body: JSON.stringify(input)
  });
