'use client';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import PageContainer from '@/components/layout/page-container';
import { useCan, useStaff } from '@/features/auth/components/staff-provider';
import { bookQueries } from '@/features/books/api/queries';
import { ArchiveButton } from '@/features/books/components/archive-book';
import { useBreadcrumbTitle } from '@/hooks/use-breadcrumbs';
import { joinNames } from '@/lib/api-types';
import { can } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { contentQueries } from '../api/queries';
import { BOOK_TABS } from '../constants/tabs';

export function BookShell({ id, children }: { id: string; children: ReactNode }) {
  const { data: book } = useSuspenseQuery(bookQueries.detail(id));
  const canManage = useCan('books.manage');
  useBreadcrumbTitle(book.title);

  return (
    <PageContainer
      pageTitle={book.title}
      pageDescription={joinNames(book.authors)}
      pageHeaderAction={canManage && <ArchiveButton book={book} />}
    >
      <BookTabs bookId={id} />
      {children}
    </PageContainer>
  );
}

function BookTabs({ bookId }: { bookId: string }) {
  const pathname = usePathname();
  const { role } = useStaff();
  const { data: overview } = useQuery(contentQueries.overview(bookId));
  const current = useRef<HTMLAnchorElement>(null);
  const root = `/dashboard/books/${bookId}`;

  // On a phone the open tab can start outside the row
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [pathname]);

  return (
    <nav aria-label='Parts of this book' className='-mx-4 mb-6 md:-mx-6'>
      <ul className='no-scrollbar flex gap-1 overflow-x-auto border-b px-4 md:px-6'>
        {BOOK_TABS.filter((tab) => !tab.permission || can(role, tab.permission)).map((tab) => {
          const href = `${root}${tab.path}`;
          const isCurrent = pathname === href;
          const count = overview && tab.count?.(overview);
          return (
            <li key={tab.path}>
              <Link
                ref={isCurrent ? current : undefined}
                href={href}
                aria-current={isCurrent ? 'page' : undefined}
                className={cn(
                  'focus-visible:ring-ring flex h-10 items-center gap-1.5 border-b-2 border-transparent px-3 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-inset',
                  isCurrent
                    ? 'border-brand font-medium'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {tab.label}
                {Boolean(count) && (
                  <span className='text-muted-foreground font-normal tabular-nums'>{count}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
