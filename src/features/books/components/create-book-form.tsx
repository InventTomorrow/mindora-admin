'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ImageUpload } from '@/features/images/components/image-upload';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { AuthorsField } from '@/features/authors/components/authors-field';
import { UnsavedChangesWarning, useUnsavedChanges } from '@/components/unsaved-changes/store';
import { categoryQueries } from '@/features/categories/api/queries';
import { toCategoryOptions } from '@/features/categories/utils/category-options';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import { bookMutations, bookQueries } from '../api/queries';
import { INTAKE_CARDS, LANGUAGE_OPTIONS } from '../constants/options';
import { bookCreateSchema, type BookCreateValues } from '../schemas/book';
import { DuplicateDialog, getDuplicates } from './duplicate-dialog';

const EMPTY: BookCreateValues = {
  intake: 'TITLE_AUTHOR',
  title: '',
  coverUrl: null,
  authorIds: [],
  edition: '',
  isbn: '',
  language: 'en',
  primaryCategoryId: ''
};

export function CreateBookForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const { data: categories = [] } = useQuery(categoryQueries.list());
  const mutation = useMutation({
    ...bookMutations.create(),
    onSuccess: (book) => {
      toast.success(`${book.title} added`);
      queryClient.setQueryData(bookQueries.detail(book.id).queryKey, book);
      useUnsavedChanges.setState({ isDirty: false });
      router.push(`/dashboard/books/${book.id}`);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...bookQueries.all(), 'list'] });
      void queryClient.invalidateQueries({ queryKey: categoryQueries.all() });
    }
  });
  const form = useAppForm({
    defaultValues: EMPTY,
    validators: { onSubmit: bookCreateSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation.mutateAsync(bookCreateSchema.parse(value)).catch(() => undefined)
  });
  const duplicates = getDuplicates(mutation.error);

  return (
    <form
      noValidate
      className='max-w-3xl'
      onSubmit={(e) => {
        e.preventDefault();
        if (!uploading) void form.handleSubmit();
      }}
    >
      <form.Subscribe selector={(state) => !state.isDefaultValue && !mutation.isSuccess}>
        {(isDirty) => <UnsavedChangesWarning isDirty={isDirty} />}
      </form.Subscribe>
      <FieldGroup className='gap-8'>
        <form.AppField
          name='intake'
          children={(field) => (
            <field.ChoiceCardsField
              label='What do you have to work from?'
              options={INTAKE_CARDS}
              className='sm:grid-cols-3'
            />
          )}
        />
        <FieldGroup>
          <form.AppField
            name='title'
            children={(field) => <field.TextField label='Title' required autoComplete='off' />}
          />
          <form.Field
            name='coverUrl'
            children={(field) => (
              <ImageUpload
                label='Book cover'
                value={field.state.value}
                onChange={field.handleChange}
                onBusyChange={setUploading}
                disabled={mutation.isPending}
              />
            )}
          />
          <form.AppField name='authorIds' mode='array' children={() => <AuthorsField />} />
          <div className='grid gap-5 sm:grid-cols-2'>
            <form.AppField
              name='edition'
              children={(field) => (
                <field.TextField
                  label='Edition'
                  description='Such as “2nd edition”. Each edition is its own book.'
                />
              )}
            />
            <form.AppField
              name='isbn'
              children={(field) => (
                <field.TextField label='ISBN' description='10 or 13 digits. Hyphens are fine.' />
              )}
            />
            <form.AppField
              name='language'
              children={(field) => (
                <field.SelectField label='Language' required options={LANGUAGE_OPTIONS} />
              )}
            />
            <form.AppField
              name='primaryCategoryId'
              children={(field) => (
                <field.ComboboxField
                  label='Main category'
                  description='You can choose this later.'
                  options={toCategoryOptions(categories)}
                  placeholder='Choose a category'
                  searchPlaceholder='Search categories'
                  clearLabel='No category yet'
                />
              )}
            />
          </div>
        </FieldGroup>
        {mutation.error && !duplicates && (
          <Alert variant='destructive'>
            <Icons.alertCircle />
            <AlertTitle>
              {getErrorMessage(mutation.error, 'Couldn’t add this book. Try again.')}
            </AlertTitle>
          </Alert>
        )}
        <div className='flex flex-wrap gap-2'>
          <form.AppForm>
            <form.SubmitButton disabled={uploading} loadingLabel='Adding book'>
              Add book
            </form.SubmitButton>
          </form.AppForm>
          <Link href='/dashboard/books' className={cn(buttonVariants({ variant: 'outline' }))}>
            Cancel
          </Link>
        </div>
      </FieldGroup>
      <DuplicateDialog
        matches={duplicates}
        confirmLabel='Add as a separate book'
        loading={mutation.isPending}
        onClose={() => mutation.reset()}
        onConfirm={() =>
          mutation.mutate({ ...bookCreateSchema.parse(form.state.values), allowDuplicate: true })
        }
      />
    </form>
  );
}
