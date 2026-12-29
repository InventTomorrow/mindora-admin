'use client';

import { Icons } from '@/components/icons';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { MutationError } from '@/components/forms/mutation-error';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { hasErrorCode } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { contentQueries } from '../api/queries';
import type { ContentSection } from '../api/types';
import { useContentAccess } from '../hooks/use-content-access';
import { useSaveSection } from '../hooks/use-section';
import {
  MAX_SUMMARY_PARAGRAPHS,
  MAX_SUMMARY_PARAGRAPH_LENGTH,
  summarySchema
} from '../schemas/content';
import { SectionConflictDialog } from './section-conflict-dialog';
import { BOOK_TAB_FORM, BookSaveFooter, BookTabSaveRegistration } from './book-tab-save';
import { SectionHeader } from './section-header';

type Section = ContentSection<'summary'>;

const paragraphsOf = (body: string) =>
  body
    .split(/\r?\n(?:[^\S\r\n]*\r?\n)+/)
    .map((p) => p.trim())
    .filter(Boolean);
const formValues = (section: Section) => ({ body: section.value.paragraphs.join('\n\n') });

const formSchema = z.object({
  body: z
    .string()
    .refine(
      (body) => summarySchema.safeParse({ paragraphs: paragraphsOf(body) }).success,
      'Use up to three paragraphs of 4,000 characters each.'
    )
});

export function SummaryView({ bookId }: { bookId: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId);
  const { data: section } = useSuspenseQuery(contentQueries.section(bookId, 'summary'));

  return (
    <section aria-label='Summary'>
      <SectionHeader
        title='Summary'
        description='Summarize the whole book in one to three paragraphs.'
        saved={section}
        book={book}
        lockedReason={lockedReason}
      />
      {canEdit ? (
        <SummaryForm key={bookId} bookId={bookId} section={section} />
      ) : (
        <div className='max-w-prose space-y-4 wrap-anywhere'>
          {section.value.paragraphs.length ? (
            section.value.paragraphs.map((paragraph, index) => (
              <p key={index} className='whitespace-pre-line'>
                {paragraph}
              </p>
            ))
          ) : (
            <p className='text-muted-foreground'>No book summary yet.</p>
          )}
        </div>
      )}
    </section>
  );
}

function SummaryForm({ bookId, section }: { bookId: string; section: Section }) {
  const queryClient = useQueryClient();
  const query = contentQueries.section(bookId, 'summary');
  const [base, setBase] = useState(section);
  const [theirs, setTheirs] = useState<Section | null>(null);
  const mutation = useSaveSection(bookId, 'summary');
  const form = useAppForm({
    defaultValues: formValues(base),
    validators: { onSubmit: formSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => save(value.body)
  });

  function adopt(next: Section) {
    setBase(next);
    setTheirs(null);
    form.reset(formValues(next));
  }

  async function save(body: string, revision = base.revision) {
    try {
      adopt(await mutation.mutateAsync({ value: { paragraphs: paragraphsOf(body) }, revision }));
      toast.success('Summary saved');
    } catch (error) {
      if (!hasErrorCode(error, 'REVISION_CONFLICT')) return;
      setTheirs(await queryClient.query({ ...query, staleTime: 0 }));
    }
  }

  useEffect(() => {
    if (section.revision === base.revision || !form.state.isDefaultValue) return;
    // oxlint-disable-next-line react/set-state-in-effect -- keep the revision and editor in sync
    setBase(section);
    form.reset(formValues(section));
  }, [section, base.revision, form]);

  return (
    <form
      id={BOOK_TAB_FORM}
      noValidate
      className='max-w-2xl'
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset disabled={mutation.isPending}>
        <FieldGroup>
          <form.AppField
            name='body'
            children={(field) => (
              <field.TextareaField
                label='Book summary'
                description='Leave a blank line between paragraphs.'
                rows={12}
                maxLength={MAX_SUMMARY_PARAGRAPHS * MAX_SUMMARY_PARAGRAPH_LENGTH + 4}
              />
            )}
          />
        </FieldGroup>
      </fieldset>
      {mutation.error && !hasErrorCode(mutation.error, 'REVISION_CONFLICT') && (
        <div className='mt-4'>
          <MutationError error={mutation.error} fallback='Couldn’t save the summary. Try again.' />
        </div>
      )}
      <form.Subscribe selector={(state) => !state.isDefaultValue}>
        {(isDirty) => (
          <BookSaveFooter dirty={isDirty}>
            <BookTabSaveRegistration canSave={isDirty} saving={mutation.isPending} />
            <Button
              type='button'
              variant='ghost'
              size='lg'
              className='cursor-pointer'
              disabled={!isDirty || mutation.isPending}
              onClick={() => {
                mutation.reset();
                form.reset();
              }}
            >
              <Icons.close aria-hidden='true' data-icon='inline-start' /> Discard
            </Button>
            <form.AppForm>
              <form.SubmitButton
                size='lg'
                className='cursor-pointer'
                disabled={!isDirty}
                loadingLabel='Saving'
              >
                <Icons.check aria-hidden='true' data-icon='inline-start' /> Save changes
              </form.SubmitButton>
            </form.AppForm>
          </BookSaveFooter>
        )}
      </form.Subscribe>
      {theirs && (
        <SectionConflictDialog
          what='the summary'
          theirs={theirs}
          loading={mutation.isPending}
          onKeepEditing={() => setTheirs(null)}
          onUseTheirs={() => {
            mutation.reset();
            adopt(theirs);
          }}
          onSaveMine={() => void save(form.state.values.body, theirs.revision)}
        />
      )}
    </form>
  );
}
