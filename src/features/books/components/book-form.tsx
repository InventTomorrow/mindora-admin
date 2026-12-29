'use client';

import { useMutation, useQueryClient, useSuspenseQueries } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { AuthorsField } from '@/features/authors/components/authors-field';
import { UnsavedChangesWarning } from '@/components/unsaved-changes/store';
import { categoryQueries, tagQueries } from '@/features/categories/api/queries';
import { toCategoryOptions } from '@/features/categories/utils/category-options';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { bookMutations, bookQueries } from '../api/queries';
import type { Book } from '../api/types';
import { DIFFICULTY_OPTIONS, LANGUAGE_OPTIONS } from '../constants/options';
import { bookUpdateSchema, type BookFormValues } from '../schemas/book';
import { mergeEdits, toFormValues } from '../utils/book-values';
import { BookSummary } from './book-summary';
import { BookCoverPanel } from './book-cover-panel';
import { ConflictDialog } from './conflict-dialog';
import { DuplicateDialog, getDuplicates } from './duplicate-dialog';
import { TaxonomySuggestionPanel } from './taxonomy-suggestion';

export function BookForm({ book }: { book: Book }) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  // The version being edited. A background refresh must not move it while there are edits, or a
  // save would silently replace someone else's work instead of being refused.
  const [base, setBase] = useState(book);
  const [theirs, setTheirs] = useState<Book | null>(null);
  const defaultValues = useMemo(() => toFormValues(base), [base]);

  const [{ data: categories }, { data: tags }, { data: options }] = useSuspenseQueries({
    queries: [categoryQueries.list(), tagQueries.list(), bookQueries.options()]
  });
  const keepIds = [base.primaryCategory, ...base.secondaryCategories].map((c) => c?.id ?? null);
  const categoryOptions = toCategoryOptions(categories, keepIds);
  const tagOptions = tags.map(({ id, name }) => ({ value: id, label: name }));

  const mutation = useMutation({
    ...bookMutations.update(),
    onSuccess: (saved) => {
      queryClient.setQueryData(bookQueries.detail(saved.id).queryKey, saved);
      adopt(saved);
      toast.success('Changes saved');
    },
    onError: async (error) => {
      if (!hasErrorCode(error, 'REVISION_CONFLICT')) return;
      setTheirs(await queryClient.query({ ...bookQueries.detail(book.id), staleTime: 0 }));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: [...bookQueries.all(), 'list'] });
      void queryClient.invalidateQueries({ queryKey: categoryQueries.all() });
      void queryClient.invalidateQueries({ queryKey: tagQueries.all() });
    }
  });

  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: bookUpdateSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => save(value)
  });

  const save = (
    values: BookFormValues,
    { revision = base.revision, allowDuplicate }: { revision?: number; allowDuplicate?: true } = {}
  ) =>
    mutation
      .mutateAsync({ ...bookUpdateSchema.parse(values), id: book.id, revision, allowDuplicate })
      .catch(() => undefined);

  function adopt(next: Book) {
    setBase(next);
    setTheirs(null);
    form.reset(toFormValues(next));
  }

  // With nothing edited, a newer version from a background refresh can simply replace this one
  useEffect(() => {
    if (book.revision === base.revision || !form.state.isDefaultValue) return;
    // oxlint-disable-next-line react/set-state-in-effect -- has to happen together with form.reset
    setBase(book);
    form.reset(toFormValues(book));
  }, [book, base.revision, form]);

  const duplicates = getDuplicates(mutation.error);
  const isExplained = duplicates || hasErrorCode(mutation.error, 'REVISION_CONFLICT');

  const summary = (
    <BookSummary book={book}>
      <form.Field
        name='coverUrl'
        children={(field) => (
          <BookCoverPanel
            book={book}
            value={field.state.value}
            editor={{
              onChange: field.handleChange,
              onBusyChange: setUploading,
              disabled: mutation.isPending
            }}
          />
        )}
      />
    </BookSummary>
  );

  const details = (
    <form
      noValidate
      className='flex min-w-0 flex-col gap-6'
      onSubmit={(e) => {
        e.preventDefault();
        if (!uploading) void form.handleSubmit();
      }}
    >
      <fieldset disabled={mutation.isPending} className='contents'>
        <Section title='The book'>
          <form.AppField
            name='title'
            children={(field) => <field.TextField label='Title' required />}
          />
          <form.AppField
            name='subtitle'
            children={(field) => <field.TextField label='Subtitle' />}
          />
          <form.AppField name='authorIds' mode='array' children={() => <AuthorsField />} />
          <div className='grid gap-5 sm:grid-cols-3'>
            <form.AppField
              name='edition'
              children={(field) => <field.TextField label='Edition' />}
            />
            <form.AppField name='isbn' children={(field) => <field.TextField label='ISBN' />} />
            <form.AppField
              name='language'
              children={(field) => (
                <field.SelectField label='Language' required options={LANGUAGE_OPTIONS} />
              )}
            />
          </div>
        </Section>

        <Section
          title='Where it belongs'
          description='Readers find the book under its main category. Additional categories list it in more places.'
        >
          <TaxonomySuggestionPanel
            bookId={book.id}
            categoryOptions={categoryOptions}
            tagOptions={tagOptions}
            onUse={({ primaryCategoryId, tagIds }) => {
              if (primaryCategoryId) {
                form.setFieldValue('primaryCategoryId', primaryCategoryId);
                // The main category can't also be an additional one
                form.setFieldValue('secondaryCategoryIds', (ids) =>
                  ids.filter((id) => id !== primaryCategoryId)
                );
              }
              form.setFieldValue('tagIds', (ids) => [...new Set([...ids, ...tagIds])]);
            }}
          />
          <form.AppField
            name='primaryCategoryId'
            children={(field) => (
              <field.ComboboxField
                label='Main category'
                options={categoryOptions}
                placeholder='Choose a category'
                searchPlaceholder='Search categories'
                clearLabel='No category'
              />
            )}
          />
          <form.AppField
            name='secondaryCategoryIds'
            mode='array'
            children={(field) => (
              <field.MultiComboboxField
                label='Additional categories'
                options={categoryOptions}
                placeholder='Search categories'
              />
            )}
          />
          <form.AppField
            name='tagIds'
            mode='array'
            children={(field) => (
              <field.MultiComboboxField
                label='Tags'
                options={tagOptions}
                placeholder='Search tags'
              />
            )}
          />
        </Section>

        <Section title='For readers'>
          <form.AppField
            name='description'
            children={(field) => <field.TextareaField label='Description' rows={4} />}
          />
          <form.AppField
            name='audience'
            children={(field) => (
              <field.TextField label='Who it’s for' placeholder='First-time founders' />
            )}
          />
          <div className='grid gap-5 sm:grid-cols-2'>
            <form.AppField
              name='difficulty'
              children={(field) => (
                <field.SelectField
                  label='Difficulty'
                  options={[{ value: '', label: 'Not set' }, ...DIFFICULTY_OPTIONS]}
                />
              )}
            />
            <form.AppField
              name='readingMinutes'
              children={(field) => (
                <field.TextField
                  label='Reading time of the full book, in minutes'
                  type='number'
                  inputMode='numeric'
                  min={1}
                />
              )}
            />
          </div>
        </Section>

        <Section title='Who’s working on it'>
          <form.AppField
            name='assignedEditorId'
            children={(field) => (
              <field.ComboboxField
                label='Assigned editor'
                options={options.editors.map(({ id, name }) => ({ value: id, label: name }))}
                placeholder='No one'
                searchPlaceholder='Search people'
                clearLabel='No one'
              />
            )}
          />
        </Section>
      </fieldset>

      {mutation.error && !isExplained && (
        <Alert variant='destructive'>
          <Icons.alertCircle />
          <AlertTitle>
            {getErrorMessage(
              mutation.error,
              'Couldn’t save. Your changes are still here, so try again.'
            )}
          </AlertTitle>
        </Alert>
      )}

      <form.Subscribe selector={(state) => !state.isDefaultValue}>
        {(isDirty) => (
          <div className='bg-background sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-t px-4 py-3 md:-mx-6 md:px-6 lg:mx-0 lg:px-0'>
            <UnsavedChangesWarning isDirty={isDirty} />
            <p role='status' className='text-muted-foreground mr-auto text-sm'>
              {isDirty ? 'You have unsaved changes' : 'Everything is saved'}
            </p>
            <Button
              type='button'
              variant='ghost'
              disabled={!isDirty || mutation.isPending || uploading}
              onClick={() => {
                mutation.reset();
                form.reset();
              }}
            >
              Discard
            </Button>
            <form.AppForm>
              <form.SubmitButton disabled={!isDirty || uploading} loadingLabel='Saving'>
                Save changes
              </form.SubmitButton>
            </form.AppForm>
          </div>
        )}
      </form.Subscribe>

      <DuplicateDialog
        matches={duplicates}
        confirmLabel='Save as a separate book'
        loading={mutation.isPending}
        onClose={() => mutation.reset()}
        onConfirm={() => void save(form.state.values, { allowDuplicate: true })}
      />
      {theirs && (
        <ConflictDialog
          base={base}
          mine={form.state.values}
          theirs={theirs}
          loading={mutation.isPending}
          onKeepEditing={() => setTheirs(null)}
          onUseTheirs={() => {
            mutation.reset();
            adopt(theirs);
          }}
          onSaveMine={() =>
            void save(mergeEdits(toFormValues(base), form.state.values, toFormValues(theirs)), {
              revision: theirs.revision
            })
          }
        />
      )}
    </form>
  );

  return (
    <>
      {summary}
      {details}
    </>
  );
}

function Section({
  title,
  description,
  children
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className='flex min-w-0 flex-col gap-3 not-first:border-t not-first:pt-6'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-base font-semibold'>{title}</h2>
        {description && <p className='text-muted-foreground text-sm'>{description}</p>}
      </div>
      <FieldGroup className='gap-4'>{children}</FieldGroup>
    </section>
  );
}
