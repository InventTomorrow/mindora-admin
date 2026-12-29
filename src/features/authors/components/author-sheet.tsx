'use client';

import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import type { Author, AuthorDetail } from '../api/types';
import { AuthorForm } from './author-form';

export function AuthorSheet({
  open,
  onClose,
  author,
  initialName,
  onSaved
}: {
  open: boolean;
  onClose: () => void;
  author?: Author;
  initialName?: string;
  onSaved?: (author: AuthorDetail) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side='bottom' className='h-[min(94dvh,58rem)] gap-0 rounded-t-xl'>
        <SheetHeader className='mx-auto w-full max-w-3xl shrink-0 pr-12'>
          <SheetTitle>{author ? 'Edit author' : 'Add an author'}</SheetTitle>
          <SheetDescription>
            {author
              ? 'Update this author’s profile.'
              : 'Create a profile to use when adding or editing books.'}
          </SheetDescription>
        </SheetHeader>
        {open && (
          <div className='min-h-0 flex-1 overflow-y-auto border-t px-4 py-5'>
            <div className='mx-auto max-w-3xl'>
              <AuthorForm
                key={author?.id ?? 'new'}
                author={author}
                initialName={initialName}
                onSaved={onSaved}
                cancel={
                  <SheetClose render={<Button type='button' variant='outline' />}>
                    Cancel
                  </SheetClose>
                }
              />
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
