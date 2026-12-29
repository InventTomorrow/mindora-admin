'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { UnsavedChangesWarning, useUnsavedChanges } from '@/components/unsaved-changes/store';
import { bookQueries } from '@/features/books/api/queries';
import { ImageUpload } from '@/features/images/components/image-upload';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { authorQueries } from '../api/queries';
import { createAuthor, updateAuthor } from '../api/service';
import type { Author, AuthorDetail } from '../api/types';
import {
  authorInputSchema,
  CURRENT_YEAR,
  type AuthorFormValues,
  type AuthorInput
} from '../schemas/author';
import { AuthorImageCredit } from './author-image-credit';

const toValues = (author?: Author, name = ''): AuthorFormValues => ({
  name: author?.name ?? name,
  bio: author?.bio ?? '',
  websiteUrl: author?.websiteUrl ?? '',
  profileImageUrl: author?.profileImageUrl ?? null,
  eraStartYear: author?.eraStartYear ?? undefined,
  eraEndYear: author?.eraEndYear ?? undefined,
  isAlive: author?.isAlive ?? null,
  nationality: author?.nationality ?? ''
});

/** Adds an author, or edits `author`. Used as a page and in a dialog over the book form. */
export function AuthorForm({
  author,
  initialName,
  warnBeforeLeaving = false,
  cancel,
  onSaved
}: {
  author?: Author;
  initialName?: string;
  /** Only for pages: a dialog must not answer for the form behind it. */
  warnBeforeLeaving?: boolean;
  cancel?: ReactNode;
  onSaved?: (author: AuthorDetail) => void;
}) {
  const queryClient = useQueryClient();
  const statusId = useId();
  const nameInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { data: nationalities = [] } = useQuery(authorQueries.nationalities());
  const mutation = useMutation({
    mutationFn: (input: AuthorInput) =>
      author ? updateAuthor({ ...input, id: author.id }) : createAuthor(input),
    onSuccess: (saved) => {
      toast.success(author ? 'Changes saved' : `${saved.name} added`);
      queryClient.setQueryData(authorQueries.detail(saved.id).queryKey, saved);
      form.reset(toValues(author ? saved : undefined));
      if (!author && !onSaved) nameInput.current?.focus();
      if (warnBeforeLeaving) useUnsavedChanges.setState({ isDirty: false });
      onSaved?.(saved);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: authorQueries.all() });
      // Books show their authors' names
      void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
    }
  });
  const form = useAppForm({
    defaultValues: toValues(author, initialName),
    validators: { onSubmit: authorInputSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => {
      const input = authorInputSchema.parse(value);
      return mutation
        .mutateAsync({
          ...input,
          eraStartYear: input.eraStartYear ?? null,
          eraEndYear: input.eraEndYear ?? null
        })
        .catch(() => undefined);
    }
  });

  return (
    <form
      noValidate
      className='max-w-2xl'
      onSubmit={(e) => {
        e.preventDefault();
        // React passes events up through dialogs, which would submit the book form as well
        e.stopPropagation();
        if (!uploading) void form.handleSubmit();
      }}
    >
      <FieldGroup>
        {mutation.error && (
          <Alert variant='destructive'>
            <Icons.alertCircle />
            <AlertTitle>
              {getErrorMessage(mutation.error, 'Couldn’t save this author. Try again.')}
            </AlertTitle>
          </Alert>
        )}
        <div className='grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-start gap-4 sm:gap-6'>
          <form.Field name='profileImageUrl'>
            {(field) => (
              <ImageUpload
                label='Profile image'
                value={field.state.value}
                onChange={field.handleChange}
                onBusyChange={setUploading}
                disabled={mutation.isPending}
              />
            )}
          </form.Field>
          <form.AppField
            name='name'
            children={(field) => (
              <field.TextField
                ref={nameInput}
                label='Full name'
                placeholder='e.g. Alex Morgan'
                required
                autoComplete='off'
                description='As it appears on their books.'
              />
            )}
          />
        </div>
        {author && (
          <form.Subscribe selector={(state) => state.values.profileImageUrl}>
            {(url) => url === author.profileImageUrl && <AuthorImageCredit author={author} />}
          </form.Subscribe>
        )}
        <div className='grid gap-4 sm:grid-cols-2'>
          <form.AppField
            name='nationality'
            children={(field) => {
              const selected = field.state.value;
              const options = nationalities.map(({ name, aliases }) => ({
                value: name,
                label: name,
                keywords: aliases
              }));
              if (selected && !options.some(({ value }) => value === selected)) {
                options.push({ value: selected, label: selected, keywords: [] });
              }
              return (
                <field.ComboboxField
                  label='Nationality'
                  placeholder='Choose or add a nationality'
                  searchPlaceholder='Search nationalities'
                  clearLabel='No nationality'
                  options={options}
                  allowCreate
                />
              );
            }}
          />
          <form.Field name='isAlive'>
            {(field) => (
              <Field>
                <FieldLabel htmlFor={statusId}>Life status</FieldLabel>
                <NativeSelect
                  id={statusId}
                  className='w-full'
                  value={field.state.value == null ? '' : String(field.state.value)}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    const value = event.target.value;
                    field.handleChange(value === '' ? null : value === 'true');
                  }}
                >
                  <NativeSelectOption value=''>Unknown</NativeSelectOption>
                  <NativeSelectOption value='true'>Living</NativeSelectOption>
                  <NativeSelectOption value='false'>Deceased</NativeSelectOption>
                </NativeSelect>
              </Field>
            )}
          </form.Field>
        </div>
        <fieldset className='grid gap-2'>
          <legend className='mb-1 text-sm font-medium'>Era of activity</legend>
          <div className='grid grid-cols-2 gap-4'>
            <form.AppField
              name='eraStartYear'
              children={(field) => (
                <field.TextField
                  label='From year'
                  type='number'
                  min={-5000}
                  max={CURRENT_YEAR}
                  placeholder='e.g. 1850'
                />
              )}
            />
            <form.AppField
              name='eraEndYear'
              children={(field) => (
                <field.TextField
                  label='To year'
                  type='number'
                  min={-5000}
                  max={CURRENT_YEAR}
                  placeholder='e.g. 1895'
                />
              )}
            />
          </div>
          <FieldDescription>
            Use negative years for BCE. Leave unknown years blank.
          </FieldDescription>
        </fieldset>
        <form.AppField
          name='bio'
          children={(field) => (
            <field.TextareaField
              label='Short bio'
              placeholder='What is this author known for?'
              rows={4}
              description='One or two sentences on who they are and why readers should listen.'
            />
          )}
        />
        <form.AppField
          name='websiteUrl'
          children={(field) => (
            <field.TextField
              label='Website'
              type='url'
              autoComplete='off'
              placeholder='https://example.com'
              icon={Icons.link}
            />
          )}
        />
        <form.Subscribe selector={(state) => !state.isDefaultValue}>
          {(isDirty) => (
            <div className='flex flex-wrap items-center gap-2'>
              {warnBeforeLeaving && <UnsavedChangesWarning isDirty={isDirty} />}
              <form.AppForm>
                <form.SubmitButton
                  disabled={uploading || (author && !isDirty)}
                  loadingLabel='Saving'
                >
                  {author ? 'Save changes' : 'Add author'}
                </form.SubmitButton>
              </form.AppForm>
              {cancel}
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  );
}
