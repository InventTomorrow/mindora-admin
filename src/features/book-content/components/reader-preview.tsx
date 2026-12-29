'use client';

import { useRef, useState } from 'react';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { Book } from '@/features/books/api/types';
import { BookCover } from '@/features/books/components/book-cover';
import type { ExperienceDraft } from '@/features/experiences/contract/card-draft';
import { cardFont } from '@/features/experiences/renderer/card-parts';
import { ReadingCardPlayer } from '@/features/experiences/renderer/phone-preview';
import { joinNames } from '@/lib/api-types';
import { contrast } from '@/lib/contrast';
import { cn } from '@/lib/utils';
import type { About, Flashcard, QuizQuestion } from '../schemas/content';
import { ReaderFlashcards, ReaderQuiz } from './reader-practice';

const modes = {
  summary: { title: 'Summary', icon: Icons.post },
  chapters: { title: 'Chapters Summary', icon: Icons.book },
  flashcards: { title: 'Flashcards', icon: Icons.cards },
  quiz: { title: 'Quiz', icon: Icons.help }
};
type Mode = keyof typeof modes;
type Screen = 'detail' | Mode;

export function ReaderPreview({
  book,
  about,
  summary,
  chapters,
  flashcards,
  quiz
}: {
  book: Book;
  about: About;
  summary: string[];
  chapters: ExperienceDraft;
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
}) {
  const [screen, setScreen] = useState<Screen>('detail');
  const moving = useRef(false);
  const details: Partial<Record<Mode, string>> = {
    summary: 'Read the overview and what the key ideas mean',
    chapters: chapters.cards.length
      ? `${chapters.cards.length} ${chapters.cards.length === 1 ? 'card' : 'cards'}`
      : undefined,
    flashcards: flashcards.length
      ? `${flashcards.length} practice ${flashcards.length === 1 ? 'card' : 'cards'}`
      : undefined,
    quiz: quiz.length ? 'Check your understanding' : undefined
  };
  const open = (next: Screen) => {
    moving.current = true;
    setScreen(next);
  };
  const back = () => open('detail');

  return (
    <div
      className={cn(
        cardFont.className,
        'bg-background mx-auto w-full max-w-[28rem] min-w-0 overflow-hidden rounded-2xl border sm:rounded-3xl'
      )}
    >
      <div className='grid min-h-14 grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center border-b px-1'>
        {screen === 'detail' ? (
          <span />
        ) : (
          <Button
            variant='ghost'
            size='icon'
            className='size-11'
            aria-label='Back to book detail'
            onClick={back}
          >
            <Icons.chevronLeft aria-hidden='true' />
          </Button>
        )}
        <h3
          key={screen}
          ref={(heading) => {
            if (heading && moving.current) {
              heading.focus();
              moving.current = false;
            }
          }}
          tabIndex={-1}
          className='scroll-mt-16 px-1 text-center text-base font-semibold'
        >
          {screen === 'detail' ? 'Book detail' : modes[screen].title}
        </h3>
      </div>
      {screen === 'detail' ? (
        <div className='space-y-7 px-4 pt-5 pb-8 text-base leading-relaxed wrap-anywhere'>
          <div className='space-y-4 text-center'>
            <BookCover {...book} className='mx-auto w-[148px] max-w-full shadow-sm' />
            <div className='space-y-1.5'>
              <h4 className='text-[1.75rem] leading-tight font-bold'>{book.title}</h4>
              <p>{joinNames(book.authors)}</p>
              <div className='flex flex-wrap items-center justify-center gap-2 text-sm'>
                {book.primaryCategory && (
                  <span className='font-semibold'>{book.primaryCategory.name}</span>
                )}
                <Badge variant={book.isPremium ? 'default' : 'secondary'}>
                  {book.isPremium ? 'Premium' : 'Free'}
                </Badge>
              </div>
            </div>
          </div>
          <dl className='divide-border grid grid-cols-3 divide-x text-center'>
            {[
              ['Rating', (book.rating ?? 0).toFixed(1)],
              ['Ratings', (book.ratingCount ?? 0).toLocaleString('en')],
              ['Finished it', (book.completedReaders ?? 0).toLocaleString('en')]
            ].map(([label, value]) => (
              <div key={label} className='flex flex-col-reverse gap-0.5 px-1'>
                <dt className='text-muted-foreground text-xs'>{label}</dt>
                <dd className='text-lg font-semibold tabular-nums'>{value}</dd>
              </div>
            ))}
          </dl>
          <Button
            className='min-h-12 w-full rounded-xl'
            onClick={() =>
              open(details.flashcards ? 'flashcards' : details.chapters ? 'chapters' : 'summary')
            }
          >
            Start learning <Icons.arrowRight data-icon='inline-end' />
          </Button>
          {book.description && <p className='whitespace-pre-line'>{book.description}</p>}
          <ReaderAbout about={about} />
          <section aria-labelledby='reader-study-modes' className='space-y-3'>
            <h4 id='reader-study-modes' className='text-lg font-semibold'>
              Study modes
            </h4>
            <div className='grid grid-cols-2 gap-3'>
              {(Object.keys(modes) as Mode[])
                .filter((mode) => details[mode])
                .map((mode) => {
                  const { title, icon: Icon } = modes[mode];
                  return (
                    <button
                      key={mode}
                      type='button'
                      className='bg-card hover:bg-muted focus-visible:ring-ring min-w-0 space-y-3 rounded-2xl border p-3 text-left outline-none focus-visible:ring-2 sm:p-4'
                      onClick={() => open(mode)}
                    >
                      <Icon aria-hidden='true' className='text-brand size-6' />
                      <span className='block space-y-1'>
                        <span className='block text-sm leading-snug font-semibold'>{title}</span>
                        <span className='text-muted-foreground block text-xs leading-relaxed'>
                          {details[mode]}
                        </span>
                      </span>
                    </button>
                  );
                })}
            </div>
          </section>
        </div>
      ) : (
        <div className='px-4 py-3 wrap-anywhere'>
          {screen === 'summary' && <ReaderSummary book={book} about={about} paragraphs={summary} />}
          {screen === 'chapters' && <ReadingCardPlayer draft={chapters} onFinish={back} />}
          {screen === 'flashcards' && (
            <ReaderFlashcards title={book.title} cards={flashcards} onFinish={back} />
          )}
          {screen === 'quiz' && <ReaderQuiz title={book.title} questions={quiz} onFinish={back} />}
        </div>
      )}
    </div>
  );
}

function ReaderAbout({ about }: { about: About }) {
  if (
    !about.introduction &&
    !about.mainIdeas.length &&
    !about.learnings.length &&
    !about.audience
  ) {
    return null;
  }
  return (
    <section className='bg-card space-y-4 rounded-2xl border p-5'>
      <h4 className='text-lg font-semibold'>About this book</h4>
      {about.introduction && <p className='whitespace-pre-line'>{about.introduction}</p>}
      {[
        { title: 'Main ideas', items: about.mainIdeas },
        { title: 'What you will learn', items: about.learnings }
      ].map(
        ({ title, items }) =>
          items.length > 0 && (
            <div key={title} className='space-y-2'>
              <h5 className='font-semibold'>{title}</h5>
              <ul className='list-disc space-y-2 ps-5'>
                {items.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )
      )}
      {about.audience && (
        <div className='space-y-1'>
          <h5 className='font-semibold'>Who it’s for</h5>
          <p className='text-muted-foreground'>{about.audience}</p>
        </div>
      )}
    </section>
  );
}

function ReaderSummary({
  book,
  about,
  paragraphs
}: {
  book: Book;
  about: About;
  paragraphs: string[];
}) {
  const tint = book.coverColor;
  const background = tint && /^#[0-9a-f]{6}$/i.test(tint) ? tint : '#4F46E5';
  const foreground = contrast(background, '#ffffff') >= 4.5 ? '#ffffff' : '#000000';
  return (
    <div className='space-y-5 pb-5'>
      <div
        className='flex flex-wrap items-center gap-4 rounded-3xl p-5'
        style={{ backgroundColor: background, color: foreground }}
      >
        <BookCover {...book} size='compact' className='w-20' />
        <div className='min-w-32 flex-1 space-y-1'>
          <h4 className='text-xl leading-tight font-bold'>{book.title}</h4>
          <p>{joinNames(book.authors)}</p>
          {book.primaryCategory && (
            <p className='text-sm font-semibold'>{book.primaryCategory.name}</p>
          )}
        </div>
      </div>
      {paragraphs.length > 0 ? (
        <div className='space-y-4 px-1 text-lg leading-7 whitespace-pre-line'>
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      ) : (
        <div className='space-y-4 px-1 text-lg leading-7'>
          <h4 className='font-semibold'>Book overview</h4>
          <p className='whitespace-pre-line'>
            {book.description?.trim() ||
              about.introduction?.trim() ||
              'An overview hasn’t been added for this book yet.'}
          </p>
          {about.mainIdeas.length > 0 && (
            <>
              <h4 className='font-semibold'>Key ideas</h4>
              <ul className='bg-card divide-border divide-y rounded-2xl border'>
                {about.mainIdeas.map((idea, index) => (
                  <li className='p-4' key={index}>
                    {idea}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
