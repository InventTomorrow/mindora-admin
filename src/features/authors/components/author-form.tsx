'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { FieldGroup } from '@/components/ui/field';
import { UnsavedChangesWarning, useUnsavedChanges } from '@/components/unsaved-changes/store';
import { bookQueries } from '@/features/books/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { authorQueries } from '../api/queries';
import { createAuthor, updateAuthor } from '../api/service';
import type { Author, AuthorDetail } from '../api/types';
import { authorInputSchema, type AuthorFormValues, type AuthorInput } from '../schemas/author';

const toValues = (author?: Author, name = ''): AuthorFormValues => ({
  name: author?.name ?? name,
  bio: author?.bio ?? '',
  websiteUrl: author?.websiteUrl ?? ''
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
  const mutation = useMutation({
    mutationFn: (input: AuthorInput) =>
      author ? updateAuthor({ ...input, id: author.id }) : createAuthor(input),
    onSuccess: (saved) => {
      toast.success(author ? 'Changes saved' : `${saved.name} added`);
      queryClient.setQueryData(authorQueries.detail(saved.id).queryKey, saved);
      form.reset(toValues(saved));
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
    onSubmit: ({ value }) =>
      mutation.mutateAsync(authorInputSchema.parse(value)).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='max-w-2xl'
      onSubmit={(e) => {
        e.preventDefault();
        // React passes events up through dialogs, which would submit the book form as well
        e.stopPropagation();
        void form.handleSubmit();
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
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField
              label='Full name'
              required
              autoComplete='off'
              description='As it appears on their books.'
            />
          )}
        />
        <form.AppField
          name='bio'
          children={(field) => (
            <field.TextareaField
              label='Short bio'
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
            />
          )}
        />
        <form.Subscribe selector={(state) => !state.isDefaultValue}>
          {(isDirty) => (
            <div className='flex flex-wrap items-center gap-2'>
              {warnBeforeLeaving && <UnsavedChangesWarning isDirty={isDirty} />}
              <form.AppForm>
                <form.SubmitButton disabled={author && !isDirty} loadingLabel='Saving'>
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
