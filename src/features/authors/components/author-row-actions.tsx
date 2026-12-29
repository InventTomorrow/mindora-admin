'use client';

import { authorPath } from '@/lib/catalog-paths';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useCan } from '@/features/auth/components/user-provider';
import { getErrorMessage } from '@/lib/api-error';
import { authorMutations, authorQueries } from '../api/queries';
import type { Author } from '../api/types';
import { AuthorSheet } from './author-sheet';

export function AuthorRowActions({ author }: { author: Author }) {
  const canManage = useCan('books.manage');
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const remove = useMutation({
    ...authorMutations.remove(),
    onSuccess: () => {
      setDeleting(false);
      toast.success(`${author.name} deleted`);
      void queryClient.invalidateQueries({ queryKey: authorQueries.all() });
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t delete this author.'))
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant='ghost' size='icon' aria-label={`Actions for ${author.name}`} />}
        >
          <Icons.ellipsis aria-hidden='true' />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuItem render={<Link href={authorPath(author)} />}>
            <Icons.eye /> View profile
          </DropdownMenuItem>
          {canManage && (
            <>
              <DropdownMenuItem onClick={() => setEditing(true)}>
                <Icons.edit /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                variant='destructive'
                disabled={author.bookCount > 0}
                onClick={() => setDeleting(true)}
              >
                <Icons.trash /> {author.bookCount ? 'Delete (used by books)' : 'Delete'}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {editing && (
        <AuthorSheet
          open
          author={author}
          onClose={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          open
          onOpenChange={setDeleting}
          title={`Delete ${author.name}?`}
          description='This removes the author’s profile from the catalog.'
          confirmLabel='Delete author'
          destructive
          loading={remove.isPending}
          onConfirm={() => remove.mutate(author.id)}
        />
      )}
    </>
  );
}
