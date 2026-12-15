'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as z from 'zod';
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
import { bookQueries } from '@/features/books/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { plural } from '@/lib/plural';
import { categoryQueries } from '../api/queries';
import { deleteCategory, reassignCategory, updateCategory } from '../api/service';
import type { Category } from '../api/types';
import { toCategoryOptions } from '../utils/category-options';

export type RetireAction = 'hide' | 'archive' | 'delete';

const COPY: Record<RetireAction, { verb: string; done: string; effect: string }> = {
  hide: {
    verb: 'Hide',
    done: 'hidden from the app',
    effect: 'Readers won’t see it in the app. You can show it again at any time.'
  },
  archive: {
    verb: 'Archive',
    done: 'archived',
    effect: 'It leaves the app and the category lists. You can bring it back at any time.'
  },
  delete: {
    verb: 'Delete',
    done: 'deleted',
    effect: 'This can’t be undone. To keep it for later, archive it instead.'
  }
};

/**
 * Takes a category out of use. Books that would be left without a home have to be moved first,
 * so the same step asks where they should go.
 */
export function RetireCategoryDialog({
  category,
  childCount,
  action,
  onClose
}: {
  category: Category;
  childCount: number;
  action: RetireAction;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const { id, name } = category;
  const { verb, done, effect } = COPY[action];

  // Deleting affects every book here. Hiding only matters for published ones.
  const booksToMove = action === 'delete' ? category.bookCount : category.publishedBookCount;
  const isBlocked = action === 'delete' && childCount > 0;

  const mutation = useMutation({
    mutationFn: async (toCategoryId: string) => {
      if (booksToMove > 0) await reassignCategory({ id, toCategoryId });
      if (action === 'delete') await deleteCategory(id);
      else {
        const status = action === 'hide' ? 'INACTIVE' : 'ARCHIVED';
        await updateCategory({ id, change: { status } });
      }
    },
    onSuccess: () => {
      toast.success(`${name} ${done}`);
      onClose();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: categoryQueries.all() });
      void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    }
  });
  const form = useAppForm({
    defaultValues: { toCategoryId: '' },
    validators: {
      onSubmit: z.object({
        toCategoryId: booksToMove > 0 ? z.string().min(1, 'Choose a category') : z.string()
      })
    },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => mutation.mutateAsync(value.toCategoryId).catch(() => undefined)
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className='sm:max-w-md'>
        <form
          noValidate
          className='contents'
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              {isBlocked ? `${name} has subcategories` : `${verb} ${name}?`}
            </DialogTitle>
            <DialogDescription>
              {isBlocked
                ? 'Move or delete its subcategories first. To take all of them out of the app at once, hide this category instead.'
                : effect}
            </DialogDescription>
          </DialogHeader>
          {!isBlocked && booksToMove > 0 && (
            <form.AppField
              name='toCategoryId'
              children={(field) => (
                <field.ComboboxField
                  label={`Move ${plural(category.bookCount, 'book')} to`}
                  description={
                    action === 'delete'
                      ? undefined
                      : 'Published books need a category that readers can see.'
                  }
                  options={toCategoryOptions(categories).filter(
                    (option) =>
                      option.value !== id &&
                      categories.find((c) => c.id === option.value)?.parentId !== id
                  )}
                  placeholder='Choose a category'
                  searchPlaceholder='Search categories'
                />
              )}
            />
          )}
          {mutation.error && (
            <Alert variant='destructive'>
              <Icons.alertCircle />
              <AlertTitle>
                {getErrorMessage(mutation.error, 'Couldn’t change this category. Try again.')}
              </AlertTitle>
            </Alert>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant='outline' />}>
              {isBlocked ? 'Close' : 'Cancel'}
            </DialogClose>
            {!isBlocked && (
              <form.AppForm>
                <form.SubmitButton variant={action === 'delete' ? 'destructive' : 'default'}>
                  {booksToMove > 0 ? `Move books and ${verb.toLowerCase()}` : verb}
                </form.SubmitButton>
              </form.AppForm>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
