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
import { MAX_ANSWERS, MAX_ITEMS, quizQuestionSchema, type QuizQuestion } from '../schemas/content';
import { ContentList } from './content-list';
import { ItemForm, ItemSheet, type Editing } from './item-sheet';
import { BookListSave } from './book-tab-save';
import { SectionHeader } from './section-header';

export function QuizView({ bookId }: { bookId: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId);
  const { section, items, isSaving, dirty, stage, discard, save } = useSectionItems(bookId, 'quiz');
  const [editing, setEditing] = useState<Editing<QuizQuestion>>(null);
  const addButton = canEdit && items.length < MAX_ITEMS.quiz && (
    <Button onClick={() => setEditing('new')}>
      <Icons.add /> Add a question
    </Button>
  );

  return (
    <section aria-label='Quiz'>
      <SectionHeader
        title='Quiz'
        description='Multiple choice. Readers pick an answer, then see the correct one and why.'
        saved={section}
        book={book}
        lockedReason={lockedReason}
        action={items.length > 0 && addButton}
      />
      {items.length === 0 ? (
        <ListEmpty
          icon='help'
          title='No questions yet'
          description='The app hides the quiz for this book until there is at least one.'
          action={addButton}
        />
      ) : (
        <ContentList
          items={items}
          noun='question'
          getName={(item) => item.question}
          canEdit={canEdit}
          isSaving={isSaving}
          onEdit={setEditing}
          onChange={stage}
          renderItem={(item) => <Question item={item} />}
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
        <QuestionForm
          item={editing === 'new' || editing === null ? undefined : editing}
          onSave={(item) => save(putItem(items, item))}
          onDone={() => setEditing(null)}
        />
      </ItemSheet>
    </section>
  );
}

function Question({ item: { question, answers, explanation } }: { item: QuizQuestion }) {
  return (
    <>
      <p className='font-medium break-words whitespace-pre-wrap'>{question}</p>
      <ul aria-label='Answers' className='my-1 flex flex-col gap-1'>
        {answers.options.map((option, i) => {
          const isCorrect = i === answers.correctIndex;
          const Icon = isCorrect ? Icons.circleCheck : Icons.circle;
          return (
            <li key={option} className='flex gap-2'>
              <Icon
                aria-hidden
                className={
                  isCorrect
                    ? 'text-success mt-0.5 size-4 shrink-0'
                    : 'text-muted-foreground mt-0.5 size-4 shrink-0'
                }
              />
              <span className='min-w-0 break-words'>
                {option}
                {isCorrect && <span className='sr-only'> (correct)</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <p className='text-muted-foreground break-words whitespace-pre-wrap'>{explanation}</p>
    </>
  );
}

const emptyQuestion = (): QuizQuestion => ({
  id: newItemId(),
  question: '',
  answers: { options: ['', '', ''], correctIndex: -1 },
  explanation: '',
  isActive: true
});

function QuestionForm({
  item,
  onSave,
  onDone
}: {
  item?: QuizQuestion;
  onSave: (item: QuizQuestion) => Promise<void>;
  onDone: () => void;
}) {
  const { save, formProps } = useItemForm({
    noun: 'question',
    isNew: !item,
    onSave,
    onDone,
    submit: () => form.handleSubmit(),
    reset: () => form.reset(emptyQuestion())
  });
  const [defaultValues] = useState(() => item ?? emptyQuestion());
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: quizQuestionSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => save(quizQuestionSchema.parse(value))
  });

  return (
    <ItemForm {...formProps} description='One question with one correct answer.'>
      <form.AppField
        name='question'
        children={(field) => (
          <field.TextareaField
            label='Question'
            placeholder='e.g. What triggers a habit loop?'
            required
            rows={3}
            maxLength={2000}
          />
        )}
      />
      <form.AppField
        name='answers'
        children={(field) => (
          <field.AnswersField
            label='Answers'
            required
            max={MAX_ANSWERS}
            maxLength={1000}
            description='Mark the correct one with the circle in front of it.'
          />
        )}
      />
      <form.AppField
        name='explanation'
        children={(field) => (
          <field.TextareaField
            label='Why it’s correct'
            placeholder='Explain why the correct answer fits the question.'
            required
            rows={4}
            maxLength={5000}
            description='Readers see this after they answer, whether they were right or not.'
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
