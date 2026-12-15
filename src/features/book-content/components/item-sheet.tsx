'use client';

import type { ReactNode } from 'react';
import { MutationError } from '@/components/forms/mutation-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';

/** The open editor: an item, or `new`. */
export type Editing<T> = T | 'new' | null;

export function ItemSheet({
  open,
  onClose,
  children
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-lg'>
        {children}
      </SheetContent>
    </Sheet>
  );
}

/** The frame of every item's form. New items can be added one after another without closing it. */
export function ItemForm({
  noun,
  isNew,
  description,
  error,
  isSaving,
  onSubmit,
  children
}: {
  noun: string;
  isNew: boolean;
  description: string;
  error: Error | null;
  isSaving: boolean;
  onSubmit: (addAnother: boolean) => void;
  children: ReactNode;
}) {
  return (
    <form
      noValidate
      className='flex h-full min-h-0 flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(false);
      }}
    >
      <SheetHeader>
        <SheetTitle>{isNew ? `Add a ${noun}` : `Edit ${noun}`}</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
      </SheetHeader>
      <FieldGroup className='min-h-0 flex-1 overflow-y-auto p-4'>
        <MutationError
          error={error}
          fallback={`Couldn’t save this ${noun}. Your text is still here, so try again.`}
        />
        {children}
      </FieldGroup>
      <SheetFooter className='flex-row flex-wrap justify-end border-t'>
        <SheetClose render={<Button type='button' variant='ghost' />}>Cancel</SheetClose>
        {isNew && (
          <Button
            type='button'
            variant='outline'
            disabled={isSaving}
            onClick={() => onSubmit(true)}
          >
            Add and start another
          </Button>
        )}
        <LoadingButton type='submit' loading={isSaving} loadingLabel='Saving'>
          {isNew ? `Add ${noun}` : 'Save changes'}
        </LoadingButton>
      </SheetFooter>
    </form>
  );
}
