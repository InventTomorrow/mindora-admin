import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getBook } from '@/features/books/api/data';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';
import { getSection } from '../api/data';
import { contentQueries } from '../api/queries';
import type { SectionName } from '../schemas/content';

/** Loads one part of a book before its page shows. */
export function SectionPage({
  bookId,
  section,
  children
}: {
  bookId: string;
  section: SectionName;
  children: ReactNode;
}) {
  const queryClient = getQueryClient();
  void queryClient
    .query({
      ...contentQueries.section(bookId, section),
      queryFn: () => getSection(bookId, section)
    })
    .catch(noop);
  return <HydrationBoundary state={dehydrate(queryClient)}>{children}</HydrationBoundary>;
}

export async function getSectionMetadata(
  title: string,
  params: Promise<{ bookId: string }>
): Promise<Metadata> {
  return { title: `${title}: ${(await orNotFound(getBook((await params).bookId))).title}` };
}
