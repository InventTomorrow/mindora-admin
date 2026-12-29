'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ImageUpload } from '@/features/images/components/image-upload';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { bookQueries } from '@/features/books/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { categoryQueries } from '../api/queries';
import { createCategory, updateCategory } from '../api/service';
import type { Category } from '../api/types';
import {
  categoryInputSchema,
  toSlug,
  type CategoryFormValues,
  type CategoryInput
} from '../schemas/category';
import { IconField, rememberCategoryIcon } from './icon-field';

/** `openId` is a category's ID, or `new`. */
export function CategorySheet({
  openId,
  parentId,
  onClose
}: {
  openId: string | null;
  parentId: string | null;
  onClose: () => void;
}) {
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const category = categories.find((c) => c.id === openId) ?? null;
  const isOpen = openId === 'new' || category !== null;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-2xl'>
        {isOpen && (
          <CategoryForm
            key={openId}
            category={category}
            parentId={parentId}
            categories={categories}
            onDone={onClose}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function CategoryForm({
  category,
  parentId,
  categories,
  onDone
}: {
  category: Category | null;
  parentId: string | null;
  categories: Category[];
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const hasChildren = categories.some((c) => c.parentId === category?.id);
  const parentOptions = categories
    .filter(
      (c) =>
        c.parentId === null &&
        c.id !== category?.id &&
        (c.status !== 'ARCHIVED' || c.id === category?.parentId)
    )
    .map(({ id, name, status }) => ({
      value: id,
      label: status === 'ARCHIVED' ? `${name} (archived)` : name,
      disabled: status === 'ARCHIVED'
    }));

  const mutation = useMutation({
    mutationFn: (input: CategoryInput) =>
      category ? updateCategory({ id: category.id, change: input }) : createCategory(input),
    onSuccess: ({ name, icon }) => {
      rememberCategoryIcon(icon);
      toast.success(category ? `${name} saved` : `${name} added`);
      onDone();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: categoryQueries.all() });
      void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    }
  });

  const defaultValues: CategoryFormValues = {
    name: category?.name ?? '',
    coverUrl: category?.coverUrl ?? null,
    slug: category?.slug ?? '',
    description: category?.description ?? '',
    icon: category?.icon ?? '',
    parentId: category?.parentId ?? parentId ?? ''
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: categoryInputSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation.mutateAsync(categoryInputSchema.parse(value)).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='flex h-full min-h-0 flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        if (!uploading) void form.handleSubmit();
      }}
    >
      <SheetHeader>
        <SheetTitle>{category ? `Edit ${category.name}` : 'Add a category'}</SheetTitle>
        <SheetDescription>
          {category
            ? 'Changes show in the app as soon as you save.'
            : 'It shows in the app as soon as you add it.'}
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className='min-h-0 flex-1 overflow-y-auto p-4'>
        {mutation.error && (
          <Alert variant='destructive'>
            <Icons.alertCircle />
            <AlertTitle>
              {getErrorMessage(mutation.error, 'Couldn’t save this category. Try again.')}
            </AlertTitle>
          </Alert>
        )}
        <form.AppField
          name='name'
          listeners={{
            // A new category's slug follows its name until someone edits the slug
            onChange: ({ value }) => {
              if (category || form.getFieldMeta('slug')?.isTouched) return;
              form.setFieldValue('slug', toSlug(value), { dontUpdateMeta: true });
            }
          }}
          children={(field) => (
            <field.TextField
              label='Name'
              placeholder='e.g. Personal finance'
              required
              autoComplete='off'
            />
          )}
        />
        <form.AppField
          name='slug'
          children={(field) => (
            <field.TextField
              label='Slug'
              placeholder='personal-finance'
              required
              autoComplete='off'
              spellCheck={false}
              description={
                category
                  ? 'Used in links. Changing it breaks links people have already shared.'
                  : 'Used in links. It’s filled in from the name.'
              }
            />
          )}
        />
        <form.AppField
          name='parentId'
          children={(field) =>
            hasChildren ? (
              <p className='text-muted-foreground text-sm'>
                This category has subcategories, so it stays at the top level.
              </p>
            ) : (
              <field.ComboboxField
                label='Inside'
                options={parentOptions}
                placeholder='Top-level category'
                clearLabel='Top-level category'
                searchPlaceholder='Search parent categories'
              />
            )
          }
        />
        <form.AppField
          name='description'
          children={(field) => (
            <field.TextareaField
              label='Description'
              placeholder='e.g. Books about saving, budgeting and investing.'
              description='One sentence readers see under the name.'
              rows={3}
            />
          )}
        />
        <form.Field
          name='coverUrl'
          children={(field) => (
            <ImageUpload
              label='Category cover'
              value={field.state.value}
              onChange={field.handleChange}
              onBusyChange={setUploading}
              disabled={mutation.isPending}
            />
          )}
        />
        <form.AppField
          name='icon'
          children={() => <IconField catalogIcons={categories.map(({ icon }) => icon)} />}
        />
      </FieldGroup>
      <SheetFooter className='flex-row justify-end border-t'>
        <SheetClose render={<Button variant='outline' />}>Cancel</SheetClose>
        <form.AppForm>
          <form.SubmitButton disabled={uploading} loadingLabel='Saving'>
            {category ? 'Save changes' : 'Add category'}
          </form.SubmitButton>
        </form.AppForm>
      </SheetFooter>
    </form>
  );
}
