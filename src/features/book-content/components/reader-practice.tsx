'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { Flashcard, QuizQuestion } from '../schemas/content';

const practiceButton = 'min-h-12 h-auto rounded-xl py-2 whitespace-normal';

export function ReaderFlashcards({
  title,
  cards,
  onFinish
}: {
  title: string;
  cards: Flashcard[];
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const card = cards[index];
  const knownCount = Object.values(marked).filter(Boolean).length;
  const go = (next: number) => {
    setFlipped(false);
    setIndex(next);
  };

  return (
    <div className='space-y-4 pb-5'>
      <h4 className='text-lg font-semibold'>{title}</h4>
      <div className='space-y-2'>
        <div
          role='status'
          className='flex flex-wrap justify-between gap-1 text-sm font-semibold tabular-nums'
        >
          <span>
            Card {index + 1} of {cards.length}
          </span>
          <span className='text-muted-foreground'>
            {knownCount}/{cards.length} known
          </span>
        </div>
        <Progress value={(knownCount / cards.length) * 100} aria-label='Known flashcards' />
      </div>
      <button
        type='button'
        aria-pressed={flipped}
        aria-label='Flip flashcard'
        onClick={() => setFlipped(!flipped)}
        className='bg-card hover:bg-muted focus-visible:ring-ring grid min-h-64 w-full content-center gap-3 rounded-3xl border p-5 text-center outline-none focus-visible:ring-2'
      >
        <span className='text-brand text-sm font-semibold'>{flipped ? 'Answer' : 'Prompt'}</span>
        <span aria-live='polite' className='text-xl font-semibold whitespace-pre-line'>
          {flipped ? card.back : card.front}
        </span>
        <span className='text-muted-foreground text-xs'>
          {flipped ? 'Tap to see prompt' : 'Tap to reveal answer'}
        </span>
      </button>
      <div className='grid grid-cols-2 gap-3'>
        <Button
          variant='outline'
          className={practiceButton}
          disabled={index === 0}
          onClick={() => go(index - 1)}
        >
          <Icons.chevronLeft /> Previous card
        </Button>
        <Button
          variant='secondary'
          className={practiceButton}
          disabled={index === cards.length - 1}
          onClick={() => go(index + 1)}
        >
          Next card <Icons.chevronRight />
        </Button>
        <Button
          variant={marked[card.id] === false ? 'secondary' : 'outline'}
          aria-pressed={marked[card.id] === false}
          className={practiceButton}
          onClick={() => setMarked({ ...marked, [card.id]: false })}
        >
          <Icons.eye /> Needs review
        </Button>
        <Button
          variant={marked[card.id] ? 'secondary' : 'default'}
          aria-pressed={Boolean(marked[card.id])}
          className={practiceButton}
          onClick={() => setMarked({ ...marked, [card.id]: true })}
        >
          <Icons.check /> Mark as known
        </Button>
      </div>
      {index === cards.length - 1 && (
        <Button variant='outline' className={cn(practiceButton, 'w-full')} onClick={onFinish}>
          Finish practice
        </Button>
      )}
    </div>
  );
}

export function ReaderQuiz({
  title,
  questions,
  onFinish
}: {
  title: string;
  questions: QuizQuestion[];
  onFinish: () => void;
}) {
  const [stage, setStage] = useState<'intro' | 'questions' | 'results'>('intro');
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number>();
  const [score, setScore] = useState(0);
  const question = questions[index];
  const correct = picked === question.answers.correctIndex;
  const answered = picked !== undefined;
  const last = index === questions.length - 1;
  const start = () => {
    setIndex(0);
    setPicked(undefined);
    setScore(0);
    setStage('questions');
  };

  if (stage !== 'questions') {
    const results = stage === 'results';
    return (
      <div className='mx-auto flex min-h-96 flex-col justify-center gap-4 py-8 text-center'>
        <div className='bg-muted text-brand mx-auto grid size-24 place-items-center rounded-full'>
          {results ? <Icons.star className='size-10' /> : <Icons.help className='size-10' />}
        </div>
        <h4 className='text-2xl font-bold'>
          {results ? `${score} / ${questions.length}` : 'Test yourself'}
        </h4>
        <p className='text-muted-foreground'>
          {results
            ? 'Questions answered correctly'
            : `${questions.length} multiple-choice ${questions.length === 1 ? 'question' : 'questions'} on ${title}`}
        </p>
        <Button className={practiceButton} onClick={start}>
          {results ? 'Retake test' : 'Start test'}
        </Button>
        {results && (
          <Button variant='secondary' className={practiceButton} onClick={onFinish}>
            Back to book
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className='space-y-4 pb-5'>
      <div className='space-y-2'>
        <div
          role='status'
          className='flex flex-wrap justify-between gap-1 text-sm font-semibold tabular-nums'
        >
          <span>
            Question {index + 1} of {questions.length}
          </span>
          <span className='text-muted-foreground'>{score} correct</span>
        </div>
        <Progress
          value={((index + (answered ? 1 : 0)) / questions.length) * 100}
          aria-label='Quiz progress'
        />
      </div>
      <div className='bg-card space-y-2 rounded-2xl border p-4'>
        <p className='text-brand text-sm font-semibold'>{title}</p>
        <h4 className='text-lg font-semibold'>{question.question}</h4>
      </div>
      <div className='grid gap-2'>
        {question.answers.options.map((option, optionIndex) => (
          <Button
            key={optionIndex}
            variant={picked === optionIndex ? 'secondary' : 'outline'}
            aria-pressed={picked === optionIndex}
            aria-disabled={answered}
            className={cn(practiceButton, 'justify-start gap-3 text-left')}
            onClick={() => {
              if (answered) return;
              setPicked(optionIndex);
              if (optionIndex === question.answers.correctIndex) setScore(score + 1);
            }}
          >
            <span aria-hidden='true' className='text-muted-foreground shrink-0'>
              {String.fromCharCode(65 + optionIndex)}
            </span>
            <span className='min-w-0'>{option}</span>
            {answered && optionIndex === question.answers.correctIndex && (
              <Icons.check className='ms-auto shrink-0' />
            )}
          </Button>
        ))}
      </div>
      {answered && (
        <>
          <div role='status' className='bg-muted space-y-1 rounded-2xl p-4'>
            <p className='font-semibold'>{correct ? 'Correct' : 'Not quite'}</p>
            {question.explanation && (
              <p className='text-muted-foreground'>{question.explanation}</p>
            )}
          </div>
          <Button
            className={cn(practiceButton, 'w-full')}
            onClick={() => {
              if (last) setStage('results');
              else {
                setIndex(index + 1);
                setPicked(undefined);
              }
            }}
          >
            {last ? 'See results' : 'Next question'}
          </Button>
        </>
      )}
    </div>
  );
}
