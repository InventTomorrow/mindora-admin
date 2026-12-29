'use client';

import { bookPath } from '@/lib/catalog-paths';
import { useMutation, useQueryClient, useSuspenseQueries } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { useCan, useUser } from '@/features/auth/components/user-provider';
import { authorQueries } from '@/features/authors/api/queries';
import { managedOptionQueries } from '@/features/managed-options/api';
import { AuthorsField } from '@/features/authors/components/authors-field';
import {
  BOOK_TAB_FORM,
  BookTabSaveRegistration
} from '@/features/book-content/components/book-tab-save';
import { UnsavedChangesWarning, useUnsavedChanges } from '@/components/unsaved-changes/store';
import { categoryQueries, tagQueries } from '@/features/categories/api/queries';
import { TaxonomySheet } from '@/features/categories/components/taxonomy-sheet';
import { toCategoryOptions } from '@/features/categories/utils/category-options';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { bookMutations, bookQueries } from '../api/queries';
import type { Book } from '../api/types';
import { DIFFICULTY_LABELS, DIFFICULTY_OPTIONS, INTAKE_CARDS } from '../constants/options';
import {
  bookCreateSchema,
  bookEditorSchema,
  bookUpdateSchema,
  type BookEditorValues
} from '../schemas/book';
import { mergeEdits, toFormValues } from '../utils/book-values';
import { BookSummary } from './book-summary';
import { BookCoverPanel } from './book-cover-panel';
import { ConflictDialog } from './conflict-dialog';
import { DuplicateDialog, getDuplicates } from './duplicate-dialog';
import { BookOptionField } from './book-option-field';
import { BookPreviewDetails } from './book-preview-details';

const NEW_BOOK: BookEditorValues = {
  intake: 'TITLE_AUTHOR',
  title: '',
  coverUrl: null,
  authorIds: [],
  edition: '',
  isbn: '',
  language: '',
  primaryCategoryId: '',
  secondaryCategoryIds: [],
  tagIds: [],
  subtitle: '',
  description: '',
  audience: '',
  difficulty: '',
  readingMinutes: undefined,
  assignedEditorId: ''
};

export function BookForm({ book }: { book?: Book }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useUser();
  const canManageTaxonomy = useCan('categories.manage');
  const [uploading, setUploading] = useState(false);
  // The version being edited. A background refresh must not move it while there are edits, or a
  // save would silently replace someone else's work instead of being refused.
  const [base, setBase] = useState(book);
  const [theirs, setTheirs] = useState<Book | null>(null);
  const [
    { data: categories },
    { data: tags },
    { data: options },
    { data: authors },
    { data: languages },
    { data: audiences }
  ] = useSuspenseQueries({
    queries: [
      categoryQueries.list(),
      tagQueries.list(),
      bookQueries.options(),
      authorQueries.options(),
      managedOptionQueries.list('languages'),
      managedOptionQueries.list('audiences')
    ]
  });
  const defaultValues = useMemo<BookEditorValues>(() => {
    if (base) return { ...toFormValues(base), intake: NEW_BOOK.intake };
    const visibleLanguages = languages.filter((item) => item.visible);
    return {
      ...NEW_BOOK,
      language:
        visibleLanguages.find(({ key }) => key === 'en')?.key ?? visibleLanguages[0]?.key ?? ''
    };
  }, [base, languages]);
  const editorId = options.editors.some((editor) => editor.id === user.id) ? user.id : '';
  const draftValues = useMemo<BookEditorValues>(
    () => ({
      ...defaultValues,
      assignedEditorId: defaultValues.assignedEditorId || editorId
    }),
    [defaultValues, editorId]
  );

  const keepIds = base
    ? [base.primaryCategory, ...base.secondaryCategories].map((c) => c?.id ?? null)
    : [];
  const categoryOptions = toCategoryOptions(categories, keepIds);
  const tagOptions = tags.map(({ id, name }) => ({ value: id, label: name }));

  function invalidateBooks() {
    void queryClient.invalidateQueries({ queryKey: [...bookQueries.all(), 'list'] });
    void queryClient.invalidateQueries({ queryKey: categoryQueries.all() });
    void queryClient.invalidateQueries({ queryKey: tagQueries.all() });
  }

  const update = useMutation({
    ...bookMutations.update(),
    onSuccess: (saved) => {
      queryClient.setQueryData(bookQueries.detail(saved.id).queryKey, saved);
      adopt(saved);
      toast.success('Changes saved');
    },
    onError: async (error) => {
      if (!book || !hasErrorCode(error, 'REVISION_CONFLICT')) return;
      setTheirs(await queryClient.query({ ...bookQueries.detail(book.id), staleTime: 0 }));
    },
    onSettled: invalidateBooks
  });
  const create = useMutation({
    ...bookMutations.create(),
    onSuccess: (saved) => {
      queryClient.setQueryData(bookQueries.detail(saved.id).queryKey, saved);
      useUnsavedChanges.setState({ isDirty: false });
      toast.success(`${saved.title} added`);
      router.push(bookPath(saved));
    },
    onSettled: invalidateBooks
  });
  const mutation = book ? update : create;
  const saving = mutation.isPending || (!book && create.isSuccess);

  function save(
    values: BookEditorValues,
    { revision, allowDuplicate }: { revision?: number; allowDuplicate?: true } = {}
  ) {
    if (base) {
      return update
        .mutateAsync({
          ...bookUpdateSchema.parse(values),
          id: base.id,
          revision: revision ?? base.revision,
          allowDuplicate
        })
        .catch(() => undefined);
    }
    return create
      .mutateAsync({ ...bookCreateSchema.parse(values), allowDuplicate })
      .catch(() => undefined);
  }

  const form = useAppForm({
    defaultValues: draftValues,
    validators: { onSubmit: bookEditorSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => save(value)
  });

  function adopt(next: Book) {
    setBase(next);
    setTheirs(null);
    form.reset({ ...toFormValues(next), intake: NEW_BOOK.intake });
  }

  // With nothing edited, a newer version from a background refresh can simply replace this one
  useEffect(() => {
    if (!book || book.revision === base?.revision || !form.state.isDefaultValue) return;
    // oxlint-disable-next-line react/set-state-in-effect -- has to happen together with form.reset
    setBase(book);
    const values = toFormValues(book);
    form.reset({
      ...values,
      intake: NEW_BOOK.intake,
      assignedEditorId: values.assignedEditorId || editorId
    });
  }, [book, base?.revision, form, editorId]);

  const duplicates = getDuplicates(mutation.error);
  const isExplained = duplicates || hasErrorCode(mutation.error, 'REVISION_CONFLICT');

  const summary = (
    <form.Subscribe selector={(state) => state.values}>
      {(values) => {
        const draftAuthors = values.authorIds.flatMap((id) => {
          const author =
            authors.find((item) => item.id === id) ?? book?.authors.find((item) => item.id === id);
          return author ? [author] : [];
        });
        const primary = categories.find((item) => item.id === values.primaryCategoryId);
        const preview = (
          <BookPreviewDetails
            title={values.title}
            subtitle={values.subtitle}
            description={values.description}
            authors={draftAuthors}
            facts={{
              Edition: values.edition,
              ISBN: values.isbn,
              Language:
                languages.find((item) => item.key === values.language)?.name ?? values.language,
              Category: primary?.name,
              'Additional categories': values.secondaryCategoryIds
                .map((id) => categories.find((item) => item.id === id)?.name)
                .filter(Boolean)
                .join(', '),
              Tags: values.tagIds
                .map((id) => tags.find((item) => item.id === id)?.name)
                .filter(Boolean)
                .join(', '),
              Audience:
                audiences.find((item) => item.key === values.audience)?.name ?? values.audience,
              Difficulty: values.difficulty ? DIFFICULTY_LABELS[values.difficulty] : undefined,
              'Reading time': values.readingMinutes ? `${values.readingMinutes} min` : undefined,
              Editor: options.editors.find((item) => item.id === values.assignedEditorId)?.name
            }}
          />
        );
        const readiness = book?.readiness.map((check) =>
          check.key === 'PRIMARY_CATEGORY'
            ? { ...check, ready: primary?.status === 'ACTIVE' }
            : check
        );
        return (
          <BookSummary
            book={book && readiness ? { ...book, readiness } : undefined}
            preview={preview}
          >
            <form.Field
              name='coverUrl'
              children={(field) => (
                <BookCoverPanel
                  book={{ title: values.title || 'Untitled book', authors: draftAuthors }}
                  value={field.state.value}
                  editor={{
                    onChange: field.handleChange,
                    onBusyChange: setUploading,
                    disabled: saving
                  }}
                />
              )}
            />
          </BookSummary>
        );
      }}
    </form.Subscribe>
  );

  const details = (
    <form
      id={book ? BOOK_TAB_FORM : undefined}
      noValidate
      className='flex min-w-0 flex-col gap-6'
      onSubmit={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        if (!uploading && !saving) void form.handleSubmit();
      }}
    >
      <fieldset disabled={saving} className='contents'>
        <Section title='The book'>
          <form.AppField
            name='title'
            children={(field) => (
              <field.TextField
                label='Title'
                placeholder='e.g. The Focused Mind'
                icon={Icons.book}
                required
              />
            )}
          />
          <form.AppField
            name='subtitle'
            children={(field) => (
              <field.TextField label='Subtitle' placeholder='e.g. A Guide to Deep Work' />
            )}
          />
          <form.AppField name='authorIds' mode='array' children={() => <AuthorsField />} />
          <div className='grid gap-5 sm:grid-cols-3'>
            <form.AppField
              name='edition'
              children={(field) => (
                <field.TextField label='Edition' placeholder='e.g. 2nd edition' />
              )}
            />
            <form.AppField
              name='isbn'
              children={(field) => <field.TextField label='ISBN' placeholder='978-0-306-40615-7' />}
            />
            <form.AppField name='language' children={() => <BookOptionField group='languages' />} />
          </div>
        </Section>

        {!book && (
          <Section title='Source material'>
            <form.AppField
              name='intake'
              children={(field) => (
                <field.ChoiceCardsField
                  label='What do you have to work from?'
                  options={INTAKE_CARDS}
                  className='xl:grid-cols-3'
                />
              )}
            />
          </Section>
        )}

        <Section
          title='Where it belongs'
          description='Readers find the book under its main category. Additional categories list it in more places.'
        >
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
          <div className='flex min-w-0 flex-col gap-2'>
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
            {canManageTaxonomy && <TaxonomySheet kind='categories' />}
          </div>
          <div className='flex min-w-0 flex-col gap-2'>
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
            {canManageTaxonomy && <TaxonomySheet kind='tags' />}
          </div>
        </Section>

        <Section title='For readers'>
          <form.AppField
            name='description'
            children={(field) => (
              <field.TextareaField
                label='Description'
                placeholder='What is the book about, and what will readers take away?'
                rows={4}
              />
            )}
          />
          <form.AppField name='audience' children={() => <BookOptionField group='audiences' />} />
          <div className='grid gap-5 sm:grid-cols-2'>
            <form.AppField
              name='difficulty'
              children={(field) => (
                <field.RadioGroupField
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
                  placeholder='e.g. 180'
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
              book
                ? 'Couldn’t save. Your changes are still here, so try again.'
                : 'Couldn’t add this book. Your changes are still here, so try again.'
            )}
          </AlertTitle>
        </Alert>
      )}

      <form.Subscribe
        selector={(state) => ({
          isDirty: !state.isDefaultValue,
          canSave:
            !state.isDefaultValue ||
            state.values.assignedEditorId !== defaultValues.assignedEditorId
        })}
      >
        {({ isDirty, canSave }) => (
          <div className='bg-background sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-2 border-t px-4 py-3 md:-mx-6 md:px-6 lg:mx-0 lg:px-0'>
            <UnsavedChangesWarning isDirty={isDirty && !create.isSuccess} />
            {book && (
              <BookTabSaveRegistration
                canSave={canSave && !uploading}
                saving={saving || uploading}
              />
            )}
            <p role='status' className='text-muted-foreground mr-auto text-sm'>
              {book
                ? canSave
                  ? 'You have unsaved changes'
                  : 'Everything is saved'
                : 'Creates a private draft'}
            </p>
            {book ? (
              <Button
                type='button'
                variant='ghost'
                size='lg'
                className='cursor-pointer'
                disabled={!isDirty || saving || uploading}
                onClick={() => {
                  mutation.reset();
                  form.reset();
                }}
              >
                <Icons.close aria-hidden='true' data-icon='inline-start' />
                Discard
              </Button>
            ) : (
              <Link
                href='/dashboard/books'
                className={buttonVariants({
                  variant: 'ghost',
                  size: 'lg',
                  className: 'cursor-pointer'
                })}
              >
                <Icons.close aria-hidden='true' data-icon='inline-start' />
                Cancel
              </Link>
            )}
            <form.AppForm>
              <form.SubmitButton
                size='lg'
                className='cursor-pointer'
                disabled={(!!book && !canSave) || saving || uploading}
                loadingLabel={book ? 'Saving' : 'Adding book'}
              >
                {book ? (
                  <Icons.check aria-hidden='true' data-icon='inline-start' />
                ) : (
                  <Icons.add aria-hidden='true' data-icon='inline-start' />
                )}
                {book ? 'Save changes' : 'Add book'}
              </form.SubmitButton>
            </form.AppForm>
          </div>
        )}
      </form.Subscribe>

      <DuplicateDialog
        matches={duplicates}
        confirmLabel={book ? 'Save as a separate book' : 'Add as a separate book'}
        loading={mutation.isPending}
        onClose={() => mutation.reset()}
        onConfirm={() => void save(form.state.values, { allowDuplicate: true })}
      />
      {base && theirs && (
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
            void save(
              {
                ...mergeEdits(toFormValues(base), form.state.values, toFormValues(theirs)),
                intake: NEW_BOOK.intake
              },
              {
                revision: theirs.revision
              }
            )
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
