'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { Button } from '@/components/ui/button';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { useContentAccess } from '../hooks/use-content-access';
import { useItemForm } from '../hooks/use-item-form';
import { newItemId, putItem, saveListDraft, useSectionItems } from '../hooks/use-section';
import { flashcardSchema, MAX_ITEMS, type Flashcard } from '../schemas/content';
import { ContentList } from './content-list';
import { ItemForm, ItemSheet, type Editing } from './item-sheet';
import { BookListSave } from './book-tab-save';
import { SectionHeader } from './section-header';

export function FlashcardsView({ bookId }: { bookId: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId);
  const { section, items, isSaving, dirty, stage, discard, save } = useSectionItems(
    bookId,
    'flashcards'
  );
  const [editing, setEditing] = useState<Editing<Flashcard>>(null);
  const addButton = canEdit && items.length < MAX_ITEMS.flashcards && (
    <Button onClick={() => setEditing('new')}>
      <Icons.add /> Add a flashcard
    </Button>
  );

  return (
    <section aria-label='Flashcards'>
      <SectionHeader
        title='Flashcards'
        description='Readers see the front, think of the answer, then turn the card over. Keep one fact on each.'
        saved={section}
        book={book}
        lockedReason={lockedReason}
        action={items.length > 0 && addButton}
      />
      {items.length === 0 ? (
        <ListEmpty
          icon='cards'
          title='No flashcards yet'
          description='The app hides flashcards for this book until there is at least one.'
          action={addButton}
        />
      ) : (
        <ContentList
          items={items}
          noun='flashcard'
          getName={(card) => card.front}
          canEdit={canEdit}
          isSaving={isSaving}
          onEdit={setEditing}
          onChange={stage}
          renderItem={(card) => (
            <>
              <p className='font-medium break-words whitespace-pre-wrap'>{card.front}</p>
              <p className='text-muted-foreground break-words whitespace-pre-wrap'>{card.back}</p>
            </>
          )}
        />
      )}
      {canEdit && (
        <BookListSave
          dirty={dirty}
          saving={isSaving}
          onDiscard={discard}
          onSave={() => saveListDraft(save)}
        />
      )}
      <ItemSheet open={editing !== null} onClose={() => setEditing(null)}>
        <FlashcardForm
          card={editing === 'new' || editing === null ? undefined : editing}
          onSave={(card) => save(putItem(items, card))}
          onDone={() => setEditing(null)}
        />
      </ItemSheet>
    </section>
  );
}

const emptyCard = (): Flashcard => ({ id: newItemId(), front: '', back: '', isActive: true });

function FlashcardForm({
  card,
  onSave,
  onDone
}: {
  card?: Flashcard;
  onSave: (card: Flashcard) => Promise<void>;
  onDone: () => void;
}) {
  const { save, formProps } = useItemForm({
    noun: 'flashcard',
    isNew: !card,
    onSave,
    onDone,
    submit: () => form.handleSubmit(),
    reset: () => form.reset(emptyCard())
  });
  const [defaultValues] = useState(() => card ?? emptyCard());
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: flashcardSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => save(flashcardSchema.parse(value))
  });

  return (
    <ItemForm {...formProps} description='Readers turn it over to check themselves.'>
      <form.AppField
        name='front'
        children={(field) => (
          <field.TextareaField
            label='Front'
            placeholder='e.g. What is a habit cue?'
            required
            rows={3}
            maxLength={2000}
            description='A question or a term.'
          />
        )}
      />
      <form.AppField
        name='back'
        children={(field) => (
          <field.TextareaField
            label='Back'
            placeholder='e.g. A signal that prompts you to start a habit.'
            required
            rows={5}
            maxLength={5000}
            description='The answer, in a sentence or two.'
          />
        )}
      />
      <form.AppField
        name='isActive'
        children={(field) => (
          <field.SwitchField
            label='Show to readers'
            description='Turn off to keep it here without showing it in the app.'
          />
        )}
      />
    </ItemForm>
  );
}
