'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { Button } from '@/components/ui/button';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { useContentAccess } from '../hooks/use-content-access';
import { useItemForm } from '../hooks/use-item-form';
import { newItemId, putItem, useSectionItems } from '../hooks/use-section';
import { MAX_ITEMS, summaryPointSchema, type SummaryPoint } from '../schemas/content';
import { ContentList } from './content-list';
import { ItemForm, ItemSheet, type Editing } from './item-sheet';
import { SectionHeader } from './section-header';

export function SummaryView({ bookId }: { bookId: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId);
  const { section, items, isSaving, saveItems } = useSectionItems(bookId, 'summary');
  const [editing, setEditing] = useState<Editing<SummaryPoint>>(null);
  const addButton = canEdit && items.length < MAX_ITEMS.summary && (
    <Button onClick={() => setEditing('new')}>
      <Icons.add /> Add an idea
    </Button>
  );

  return (
    <section aria-label='Summary'>
      <SectionHeader
        title='Summary'
        description='The written summary: the book’s description first, then its key ideas in order.'
        saved={section}
        book={book}
        lockedReason={lockedReason}
        action={items.length > 0 && addButton}
      />
      <div className='mb-6 max-w-3xl'>
        <h3 className='text-sm font-semibold'>Opening</h3>
        <p className={book.description ? 'mt-1 max-w-prose' : 'text-muted-foreground mt-1'}>
          {book.description ??
            'This book has no description yet, so the summary opens with nothing.'}
        </p>
        {canEdit && (
          <Link
            href={`/dashboard/books/${bookId}`}
            className='focus-visible:ring-ring mt-1 inline-block rounded-sm text-sm underline underline-offset-4 outline-none focus-visible:ring-2'
          >
            {book.description ? 'Change it in the book’s details' : 'Add one in the book’s details'}
          </Link>
        )}
      </div>
      <h3 className='mb-2 text-sm font-semibold'>Key ideas</h3>
      {items.length === 0 ? (
        <ListEmpty
          icon='bulb'
          title='No key ideas yet'
          description='Add the handful of ideas a reader should remember.'
          action={addButton}
        />
      ) : (
        <ContentList
          items={items}
          noun='idea'
          getName={(point) => point.term}
          canEdit={canEdit}
          isSaving={isSaving}
          onEdit={setEditing}
          onChange={saveItems}
          renderItem={(point) => (
            <>
              <p className='font-medium break-words'>{point.term}</p>
              <p className='text-muted-foreground break-words whitespace-pre-wrap'>
                {point.meaning}
              </p>
            </>
          )}
        />
      )}
      <ItemSheet open={editing !== null} onClose={() => setEditing(null)}>
        <PointForm
          point={editing === 'new' || editing === null ? undefined : editing}
          onSave={(point) => saveItems(putItem(items, point))}
          onDone={() => setEditing(null)}
        />
      </ItemSheet>
    </section>
  );
}

const emptyPoint = (): SummaryPoint => ({ id: newItemId(), term: '', meaning: '' });

function PointForm({
  point,
  onSave,
  onDone
}: {
  point?: SummaryPoint;
  onSave: (point: SummaryPoint) => Promise<void>;
  onDone: () => void;
}) {
  const { save, formProps } = useItemForm({
    noun: 'idea',
    isNew: !point,
    onSave,
    onDone,
    submit: () => form.handleSubmit(),
    reset: () => form.reset(emptyPoint())
  });
  const [defaultValues] = useState(() => point ?? emptyPoint());
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: summaryPointSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => save(summaryPointSchema.parse(value))
  });

  return (
    <ItemForm {...formProps} description='One thing the book teaches, and what it means.'>
      <form.AppField
        name='term'
        children={(field) => <field.TextField label='Idea' required maxLength={200} />}
      />
      <form.AppField
        name='meaning'
        children={(field) => (
          <field.TextareaField
            label='What it means'
            required
            rows={6}
            maxLength={2000}
            description='Explain it to someone who hasn’t read the book.'
          />
        )}
      />
    </ItemForm>
  );
}
