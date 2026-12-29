'use client';

import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { UnsavedChangesWarning } from '@/components/unsaved-changes/store';

export const BOOK_TAB_FORM = 'book-tab-form';
export type BookTabSaveState = { canSave: boolean; saving: boolean };
export const BookTabSaveContext = createContext<((value: BookTabSaveState | null) => void) | null>(
  null
);

export function BookTabSaveRegistration({ canSave, saving }: BookTabSaveState) {
  const setSave = useContext(BookTabSaveContext);
  useEffect(() => {
    setSave?.({ canSave, saving });
    return () => setSave?.(null);
  }, [canSave, saving, setSave]);
  return null;
}

export function BookSaveFooter({ dirty, children }: { dirty: boolean; children: ReactNode }) {
  return (
    <div className='bg-background sticky bottom-0 z-10 -mx-4 mt-6 flex flex-wrap items-center gap-2 border-t px-4 py-3 md:-mx-6 md:px-6 lg:mx-0 lg:px-0'>
      <UnsavedChangesWarning isDirty={dirty} />
      <p role='status' className='text-muted-foreground mr-auto text-sm'>
        {dirty ? 'You have unsaved changes' : 'Everything is saved'}
      </p>
      {children}
    </div>
  );
}

export function BookListSave({
  dirty,
  saving,
  onDiscard,
  onSave
}: {
  dirty: boolean;
  saving: boolean;
  onDiscard: () => void;
  onSave: () => void;
}) {
  return (
    <form
      id={BOOK_TAB_FORM}
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty && !saving) onSave();
      }}
    >
      <BookTabSaveRegistration canSave={dirty} saving={saving} />
      <BookSaveFooter dirty={dirty}>
        <Button
          type='button'
          variant='ghost'
          size='lg'
          className='cursor-pointer'
          disabled={!dirty || saving}
          onClick={onDiscard}
        >
          <Icons.close aria-hidden='true' data-icon='inline-start' /> Discard
        </Button>
        <LoadingButton
          type='submit'
          size='lg'
          className='cursor-pointer'
          disabled={!dirty}
          loading={saving}
          loadingLabel='Saving'
        >
          <Icons.check aria-hidden='true' data-icon='inline-start' /> Save changes
        </LoadingButton>
      </BookSaveFooter>
    </form>
  );
}
