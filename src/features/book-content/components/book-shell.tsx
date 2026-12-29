'use client';

import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { useUnsavedChanges } from '@/components/unsaved-changes/store';
import { useCan, useUser } from '@/features/auth/components/user-provider';
import { bookQueries } from '@/features/books/api/queries';
import { ArchiveButton } from '@/features/books/components/archive-book';
import { PublishBookButton } from '@/features/books/components/publish-book-button';
import { useBreadcrumbTitle } from '@/hooks/use-breadcrumbs';
import { bookPath } from '@/lib/catalog-paths';
import { joinNames } from '@/lib/api-types';
import { can } from '@/lib/permissions';
import { cn } from '@/lib/utils';
import { contentQueries } from '../api/queries';
import { BOOK_TABS } from '../constants/tabs';
import { BOOK_TAB_FORM, BookTabSaveContext, type BookTabSaveState } from './book-tab-save';

export function BookShell({ id, children }: { id: string; children: ReactNode }) {
  const { data: book } = useSuspenseQuery(bookQueries.detail(id));
  const canManage = useCan('books.manage');
  const canPublish = useCan('content.approve');
  const dirty = useUnsavedChanges((state) => state.isDirty);
  const [save, setSave] = useState<BookTabSaveState | null>(null);
  useBreadcrumbTitle(book.title);

  return (
    <PageContainer
      pageTitle={book.title}
      pageDescription={joinNames(book.authors)}
      pageHeaderAction={
        <>
          <Link
            href={bookPath(book) + '/reader-preview'}
            className={buttonVariants({ variant: 'outline' })}
          >
            Reader preview
          </Link>
          {canManage && <ArchiveButton book={book} />}
          {canPublish && <PublishBookButton book={book} disabled={dirty || !!save?.saving} />}
          {save && (
            <LoadingButton
              type='submit'
              form={BOOK_TAB_FORM}
              size='lg'
              className='cursor-pointer'
              disabled={!save.canSave}
              loading={save.saving}
              loadingLabel='Saving draft'
            >
              <Icons.check aria-hidden='true' data-icon='inline-start' /> Save draft
            </LoadingButton>
          )}
        </>
      }
    >
      <BookTabs bookId={id} root={bookPath(book)} />
      <BookTabSaveContext.Provider value={setSave}>{children}</BookTabSaveContext.Provider>
    </PageContainer>
  );
}

function BookTabs({ bookId, root }: { bookId: string; root: string }) {
  const pathname = usePathname();
  const { role } = useUser();
  const { data: overview } = useQuery(contentQueries.overview(bookId));
  const current = useRef<HTMLAnchorElement>(null);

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
