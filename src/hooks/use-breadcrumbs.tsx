'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { navGroups } from '@/config/nav-config';

type Crumb = { title: string; link: string };

const TITLES: Record<string, string> = {
  ...Object.fromEntries(navGroups.flatMap((g) => g.items.map((item) => [item.url, item.title]))),
  '/dashboard/authors/new': 'Add an author',
  '/dashboard/books/new': 'Add by hand',
  '/dashboard/invoices/new': 'Create an invoice',
  '/dashboard/notifications': 'Notifications',
  '/dashboard/preferences': 'Your preferences',
  '/dashboard/profile': 'Your profile'
};

/** Pages inside a record, named by the last part of their address. */
const SEGMENTS: Record<string, string> = {
  edit: 'Edit',
  'visual-summary': 'Visual summary',
  studio: 'Card studio',
  summary: 'Summary',
  flashcards: 'Flashcards',
  quiz: 'Quiz',
  about: 'About',
  reviews: 'Reviews'
};

const useCrumbTitle = create<{ title: string | null }>(() => ({ title: null }));

/** Names the record in the trail, where the address has only its ID. */
export function useBreadcrumbTitle(title: string) {
  useEffect(() => {
    useCrumbTitle.setState({ title });
    return () => useCrumbTitle.setState({ title: null });
  }, [title]);
}

export function useBreadcrumbs(): Crumb[] {
  const pathname = usePathname();
  const pageTitle = useCrumbTitle((state) => state.title);

  return useMemo(() => {
    // /dashboard itself is not a page people visit, so the trail starts at the section
    const segments = pathname.split('/').filter(Boolean).slice(1);
    return segments.map((segment, i) => {
      const link = `/dashboard/${segments.slice(0, i + 1).join('/')}`;
      return {
        link,
        // The first two parts are the section and its record
        title: TITLES[link] ?? (i > 1 ? SEGMENTS[segment] : undefined) ?? pageTitle ?? 'Details'
      };
    });
  }, [pathname, pageTitle]);
}
