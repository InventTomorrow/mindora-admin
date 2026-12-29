'use client';

import { bookPath } from '@/lib/catalog-paths';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FactList } from '@/components/fact-list';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { StatusLabel } from '@/components/status-label';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { leavePage, useUnsavedChanges } from '@/components/unsaved-changes/store';
import { useCan } from '@/features/auth/components/user-provider';
import { BookCover } from '@/features/books/components/book-cover';
import { BOOK_STATUS } from '@/features/books/constants/options';
import { useBreadcrumbTitle } from '@/hooks/use-breadcrumbs';
import { getErrorMessage } from '@/lib/api-error';
import { plural } from '@/lib/plural';
import { authorMutations, authorQueries } from '../api/queries';
import type { AuthorBook, AuthorDetail as AuthorProfile } from '../api/types';
import { authorEra, lifeStatus } from '../author-metadata';
import { AuthorForm } from './author-form';
import { AuthorImageCredit } from './author-image-credit';

export function AuthorDetail({ id }: { id: string }) {
  const { data: author } = useSuspenseQuery(authorQueries.detail(id));
  const canManage = useCan('books.manage');
  useBreadcrumbTitle(author.name);

  return (
    <PageContainer
      pageTitle={author.name}
      pageDescription={plural(author.books.length, 'book')}
      // The server keeps an author while books list them, so there is nothing to offer then
      pageHeaderAction={
        canManage && author.books.length === 0 && <DeleteAuthorButton author={author} />
      }
    >
      <div className='grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]'>
        <section aria-label='Profile' className='min-w-0'>
          {canManage ? (
            <AuthorForm key={author.id} author={author} warnBeforeLeaving />
          ) : (
            <AuthorFacts author={author} />
          )}
        </section>
        <section className='flex min-w-0 flex-col gap-3'>
          <h2 className='text-base font-semibold'>Books</h2>
          <AuthorBooks books={author.books} />
        </section>
      </div>
    </PageContainer>
  );
}

function AuthorBooks({ books }: { books: AuthorBook[] }) {
  if (books.length === 0) {
    return (
      <p className='text-muted-foreground text-sm'>
        Books appear here when you choose this author in a book’s details.
      </p>
    );
  }
  return (
    <ul className='divide-y rounded-lg border'>
      {books.map((book) => (
        <li key={book.id}>
          <Link
            href={bookPath(book)}
            className='hover:bg-muted focus-visible:ring-ring flex items-center gap-3 p-3 outline-none focus-visible:ring-2 focus-visible:ring-inset'
          >
            <BookCover
              size='thumb'
              title={book.title}
              authors={book.authors}
              coverUrl={book.coverUrl}
            />
            <span className='min-w-0 flex-1'>
              <span className='block truncate font-medium'>{book.title}</span>
              {book.edition && (
                <span className='text-muted-foreground block truncate text-sm'>{book.edition}</span>
              )}
            </span>
            <StatusLabel {...BOOK_STATUS[book.status]} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The profile for people who can't edit it. */
function AuthorFacts({ author }: { author: AuthorProfile }) {
  return (
    <div className='flex flex-col gap-6'>
      <Alert>
        <Icons.lock />
        <AlertTitle>
          You can look but not edit. Content Editors and Super Admins manage authors.
        </AlertTitle>
      </Alert>
      <Avatar
        size='lg'
        className='size-24 rounded-lg after:rounded-lg [&_[data-slot=avatar-image]]:rounded-lg [&_[data-slot=avatar-fallback]]:rounded-lg'
      >
        {author.profileImageUrl && (
          <AvatarImage
            src={author.profileImageUrl}
            referrerPolicy='no-referrer'
            alt={`Portrait of ${author.name}`}
          />
        )}
        <AvatarFallback aria-label='Default author avatar' role='img'>
          <Icons.user aria-hidden='true' className='size-9' />
        </AvatarFallback>
      </Avatar>
      <AuthorImageCredit author={author} />
      <FactList
        facts={[
          ['Short bio', author.bio],
          ['Nationality', author.nationality],
          ['Era of activity', authorEra(author)],
          ['Life status', lifeStatus(author.isAlive)],
          [
            'Website',
            author.websiteUrl && (
              <a
                key='website'
                href={author.websiteUrl}
                target='_blank'
                rel='noreferrer'
                className='break-all underline underline-offset-4'
              >
                {author.websiteUrl}
                <span className='sr-only'> (opens in a new tab)</span>
              </a>
            )
          ]
        ]}
      />
    </div>
  );
}

function DeleteAuthorButton({ author }: { author: AuthorProfile }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);
  const mutation = useMutation({
    ...authorMutations.remove(),
    onSuccess: () => {
      toast.success(`${author.name} deleted`);
      useUnsavedChanges.setState({ isDirty: false });
      router.push('/dashboard/authors');
      // Not the profile itself: it's still on screen and would load as missing
      void queryClient.invalidateQueries({ queryKey: [...authorQueries.all(), 'list'] });
      void queryClient.invalidateQueries({ queryKey: authorQueries.options().queryKey });
    },
    onError: (error) => {
      setIsAsking(false);
      toast.error(getErrorMessage(error, 'Couldn’t delete this author. Try again.'));
      void queryClient.invalidateQueries({ queryKey: authorQueries.all() });
    }
  });

  return (
    <>
      <Button variant='outline' onClick={() => leavePage(() => setIsAsking(true))}>
        <Icons.trash /> Delete
      </Button>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={`Delete ${author.name}?`}
        description='No books list this author. This can’t be undone.'
        confirmLabel='Delete author'
        destructive
        loading={mutation.isPending || mutation.isSuccess}
        onConfirm={() => mutation.mutate(author.id)}
      />
    </>
  );
}
