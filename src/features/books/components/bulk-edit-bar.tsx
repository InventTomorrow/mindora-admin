'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactTable } from '@tanstack/react-table';
import { useState } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldGroup } from '@/components/ui/field';
import { categoryQueries, tagQueries } from '@/features/categories/api/queries';
import type { Category } from '@/features/categories/api/types';
import { toCategoryOptions } from '@/features/categories/utils/category-options';
import { getErrorMessage } from '@/lib/api-error';
import type { DataTableFeatures } from '@/lib/data-table-features';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { plural } from '@/lib/plural';
import { bookMutations, bookQueries } from '../api/queries';
import type { Book } from '../api/types';
import { bulkUpdateSchema } from '../schemas/book';

export function BulkEditBar({
  table,
  categories
}: {
  table: ReactTable<DataTableFeatures, Book, unknown>;
  categories: Category[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <table.Subscribe selector={() => table.getSelectedRowIds().length}>
      {(count) => (
        <div
          role='region'
          aria-label='Selected books'
          className='bg-muted flex flex-wrap items-center gap-2 rounded-lg border p-2 pl-3'
        >
          <p className='mr-auto text-sm font-medium'>{plural(count, 'book')} selected</p>
          <Button variant='ghost' onClick={() => table.resetRowSelection(true)}>
            Clear selection
          </Button>
          <Button onClick={() => setOpen(true)}>
            <Icons.tag /> Set categories and tags
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className='sm:max-w-md'>
              <BulkEditForm
                ids={table.getSelectedRowIds()}
                categories={categories}
                onDone={() => {
                  setOpen(false);
                  table.resetRowSelection(true);
                }}
              />
            </DialogContent>
          </Dialog>
        </div>
      )}
    </table.Subscribe>
  );
}

function BulkEditForm({
  ids,
  categories,
  onDone
}: {
  ids: string[];
  categories: Category[];
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: tags = [] } = useQuery(tagQueries.list());
  const categoryOptions = toCategoryOptions(categories);
  const mutation = useMutation({
    ...bookMutations.bulkUpdate(),
    onSuccess: ({ updated }) => {
      toast.success(`${plural(updated, 'book')} updated`);
      onDone();
    },
    onSettled: () => {
      // Categories and tags count their books
      for (const queryKey of [bookQueries.all(), categoryQueries.all(), tagQueries.all()]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }
  });
  const form = useAppForm({
    defaultValues: {
      ids,
      primaryCategoryId: '' as string | null,
      addCategoryIds: [] as string[],
      addTagIds: [] as string[]
    },
    validators: { onSubmit: bulkUpdateSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation.mutateAsync(bulkUpdateSchema.parse(value)).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='contents'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Set categories and tags</DialogTitle>
        <DialogDescription>
          Applies to {plural(ids.length, 'book')}. Anything you leave empty stays as it is.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup>
        {mutation.error && (
          <Alert variant='destructive'>
            <Icons.alertCircle />
            <AlertTitle>
              {getErrorMessage(mutation.error, 'Couldn’t update these books. Try again.')}
            </AlertTitle>
          </Alert>
        )}
        <form.AppField
          name='primaryCategoryId'
          children={(field) => (
            <field.ComboboxField
              label='Main category'
              description='Replaces the one each book has now.'
              options={categoryOptions}
              placeholder='Keep as it is'
              searchPlaceholder='Search categories'
              clearLabel='Keep as it is'
            />
          )}
        />
        <form.AppField
          name='addCategoryIds'
          mode='array'
          children={(field) => (
            <field.MultiComboboxField
              label='Add to these categories'
              options={categoryOptions}
              placeholder='Search categories'
            />
          )}
        />
        <form.AppField
          name='addTagIds'
          mode='array'
          children={(field) => (
            <field.MultiComboboxField
              label='Add tags'
              options={tags.map(({ id, name }) => ({ value: id, label: name }))}
              placeholder='Search tags'
            />
          )}
        />
      </FieldGroup>
      <DialogFooter>
        <DialogClose render={<Button variant='outline' />}>Cancel</DialogClose>
        <form.AppForm>
          <form.SubmitButton loadingLabel='Updating books'>
            Update {plural(ids.length, 'book')}
          </form.SubmitButton>
        </form.AppForm>
      </DialogFooter>
    </form>
  );
}
