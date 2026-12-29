'use client';

import type { ReactNode } from 'react';
import { MutationError } from '@/components/forms/mutation-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { LoadingButton } from '@/components/ui/loading-button';
import { cn } from '@/lib/utils';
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
  side = 'right',
  children
}: {
  open: boolean;
  onClose: () => void;
  side?: 'right' | 'bottom';
  children: ReactNode;
}) {
  const isBottom = side === 'bottom';
  return (
    <Sheet
      open={open}
      disablePointerDismissal={isBottom}
      onOpenChange={(isOpen, event) => {
        if (isOpen) return;
        if (isBottom && event.reason !== 'close-press') {
          event.cancel();
          return;
        }
        onClose();
      }}
    >
      <SheetContent
        side={side}
        className={
          isBottom
            ? 'w-full gap-0 overflow-hidden rounded-t-xl data-[side=bottom]:h-[97dvh]'
            : 'data-[side=right]:w-full sm:data-[side=right]:max-w-lg'
        }
      >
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
  preview,
  children
}: {
  noun: string;
  isNew: boolean;
  description: string;
  error: Error | null;
  isSaving: boolean;
  onSubmit: (addAnother: boolean) => void;
  preview?: ReactNode;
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
      <SheetHeader className={cn(preview && 'shrink-0 border-b px-5 py-4 pr-12 sm:px-8 sm:pr-12')}>
        <SheetTitle>{isNew ? `Add a ${noun}` : `Edit ${noun}`}</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
      </SheetHeader>
      <div
        className={cn(
          'min-h-0 flex-1 overflow-y-auto',
          preview && 'md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:overflow-hidden'
        )}
      >
        <FieldGroup
          className={cn('p-4', preview && 'px-5 py-6 sm:px-8 md:min-h-0 md:overflow-y-auto')}
        >
          <MutationError
            error={error}
            fallback={`Couldn’t save this ${noun}. Your text is still here, so try again.`}
          />
          {children}
        </FieldGroup>
        {preview}
      </div>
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
