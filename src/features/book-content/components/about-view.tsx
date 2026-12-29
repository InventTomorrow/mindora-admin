'use client';

import { Icons } from '@/components/icons';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FactList } from '@/components/fact-list';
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
import { aboutSchema, type About } from '../schemas/content';
import { SectionConflictDialog } from './section-conflict-dialog';
import { BOOK_TAB_FORM, BookSaveFooter, BookTabSaveRegistration } from './book-tab-save';
import { SectionHeader } from './section-header';

type Section = ContentSection<'about'>;

export function AboutView({ bookId }: { bookId: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId);
  const { data: section } = useSuspenseQuery(contentQueries.section(bookId, 'about'));

  return (
    <section aria-label='About'>
      <SectionHeader
        title='About this book'
        description='What readers see before they start: what the book is about and why it’s worth their time.'
        saved={section}
        book={book}
        lockedReason={lockedReason}
      />
      {canEdit ? (
        <AboutForm bookId={bookId} section={section} />
      ) : (
        <AboutFacts about={section.value} />
      )}
    </section>
  );
}

function AboutFacts({ about }: { about: About }) {
  const toList = (lines: string[]) =>
    lines.length > 0 && (
      <ul className='list-disc pl-5'>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    );
  return (
    <FactList
      facts={[
        ['Introduction', about.introduction],
        ['Main ideas', toList(about.mainIdeas)],
        ['What readers learn', toList(about.learnings)],
        ['Who should read it', about.audience]
      ]}
    />
  );
}

function AboutForm({ bookId, section }: { bookId: string; section: Section }) {
  const queryClient = useQueryClient();
  const query = contentQueries.section(bookId, 'about');
  // The version being edited. A background refresh must not move it while there are edits, or a
  // save would silently replace someone else's work instead of being refused.
  const [base, setBase] = useState(section);
  const [theirs, setTheirs] = useState<Section | null>(null);
  const mutation = useSaveSection(bookId, 'about');

  const form = useAppForm({
    defaultValues: base.value,
    validators: { onSubmit: aboutSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => save(value)
  });

  function adopt(next: Section) {
    setBase(next);
    setTheirs(null);
    form.reset(next.value);
  }

  async function save(value: About, revision = base.revision) {
    try {
      adopt(await mutation.mutateAsync({ value: aboutSchema.parse(value), revision }));
      toast.success('Changes saved');
    } catch (error) {
      if (!hasErrorCode(error, 'REVISION_CONFLICT')) return;
      setTheirs(await queryClient.query({ ...query, staleTime: 0 }));
    }
  }

  // With nothing edited, a newer version from a background refresh can simply replace this one
  useEffect(() => {
    if (section.revision === base.revision || !form.state.isDefaultValue) return;
    // oxlint-disable-next-line react/set-state-in-effect -- has to happen together with form.reset
    setBase(section);
    form.reset(section.value);
  }, [section, base.revision, form]);

  return (
    <form
      id={BOOK_TAB_FORM}
      noValidate
      className='max-w-2xl'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <fieldset disabled={mutation.isPending} className='contents'>
        <FieldGroup>
          <form.AppField
            name='introduction'
            children={(field) => (
              <field.TextareaField
                label='Introduction'
                placeholder='What problem does this book help readers solve?'
                rows={5}
                maxLength={10_000}
                description='Two or three sentences that make someone want to read on.'
              />
            )}
          />
          <form.AppField
            name='mainIdeas'
            children={(field) => (
              <field.TextListField
                label='Main ideas'
                itemLabel='Main idea'
                placeholder='e.g. Small habits compound over time.'
                addLabel='Add a main idea'
                maxLength={500}
                maxItems={100}
              />
            )}
          />
          <form.AppField
            name='learnings'
            children={(field) => (
              <field.TextListField
                label='What readers learn'
                description='Start with a verb.'
                placeholder='e.g. Test an idea in days.'
                itemLabel='Learning'
                addLabel='Add a learning'
                maxLength={500}
                maxItems={100}
              />
            )}
          />
          <form.AppField
            name='audience'
            children={(field) => (
              <field.TextareaField
                label='Who should read it'
                placeholder='e.g. First-time founders testing a business idea.'
                rows={3}
                maxLength={5000}
              />
            )}
          />
        </FieldGroup>
      </fieldset>

      {!hasErrorCode(mutation.error, 'REVISION_CONFLICT') && mutation.error && (
        <div className='mt-6'>
          <MutationError
            error={mutation.error}
            fallback='Couldn’t save. Your changes are still here, so try again.'
          />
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
          what='this page'
          theirs={theirs}
          loading={mutation.isPending}
          onKeepEditing={() => setTheirs(null)}
          onUseTheirs={() => {
            mutation.reset();
            adopt(theirs);
          }}
          onSaveMine={() => void save(form.state.values, theirs.revision)}
        />
      )}
    </form>
  );
}
