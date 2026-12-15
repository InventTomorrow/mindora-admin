'use client';

import { useId, useRef, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type AnswersValue = {
  options: string[];
  /** -1 until someone marks the correct answer. */
  correctIndex: number;
};

/** The answers to a question. The round button in front marks the correct one. */
export function AnswersInput({
  value,
  onChange,
  onBlur,
  min = 2,
  max,
  maxLength,
  readOnly,
  isInvalid
}: {
  value: AnswersValue;
  onChange: (value: AnswersValue) => void;
  onBlur?: () => void;
  min?: number;
  max: number;
  maxLength: number;
  readOnly?: boolean;
  isInvalid?: boolean;
}) {
  const name = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const [added, setAdded] = useState(-1);
  const { options, correctIndex } = value;
  const isFull = options.length >= max;

  const remove = (index: number) => {
    setAdded(-1);
    onChange({
      options: options.toSpliced(index, 1),
      // The mark follows its answer, and goes when the answer goes
      correctIndex:
        index === correctIndex ? -1 : index < correctIndex ? correctIndex - 1 : correctIndex
    });
    addButton.current?.focus();
  };

  return (
    <div className='flex flex-col gap-2'>
      <ul className='flex flex-col gap-2'>
        {options.map((option, i) => {
          const isCorrect = i === correctIndex;
          return (
            // oxlint-disable-next-line react/no-array-index-key -- plain text, every input controlled
            <li key={i} className='flex items-center gap-1'>
              <label className='has-focus-visible:ring-ring relative grid size-9 shrink-0 cursor-pointer place-items-center rounded-md has-focus-visible:ring-2'>
                <input
                  type='radio'
                  name={name}
                  checked={isCorrect}
                  disabled={readOnly}
                  aria-label={`Answer ${i + 1} is correct`}
                  aria-invalid={(isInvalid && correctIndex < 0) || undefined}
                  className='absolute inset-0 cursor-pointer opacity-0'
                  onBlur={onBlur}
                  onChange={() => onChange({ options, correctIndex: i })}
                />
                {isCorrect ? (
                  <Icons.circleCheck aria-hidden className='text-success size-5' />
                ) : (
                  <Icons.circle aria-hidden className='text-muted-foreground size-5' />
                )}
              </label>
              <Input
                value={option}
                aria-label={`Answer ${i + 1}`}
                aria-invalid={(isInvalid && !option.trim()) || undefined}
                maxLength={maxLength}
                readOnly={readOnly}
                autoComplete='off'
                // Only an answer someone has just added takes the focus
                // oxlint-disable-next-line jsx-a11y/no-autofocus
                autoFocus={i === added}
                className={cn(isCorrect && 'font-medium')}
                onBlur={onBlur}
                onChange={(e) =>
                  onChange({ options: options.with(i, e.target.value), correctIndex })
                }
              />
              {!readOnly && options.length > min && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={`Remove answer ${i + 1}`}
                  onClick={() => remove(i)}
                >
                  <Icons.trash />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      {!readOnly && (
        <Button
          ref={addButton}
          type='button'
          variant='outline'
          className='self-start'
          aria-disabled={isFull}
          onClick={() => {
            if (isFull) return;
            setAdded(options.length);
            onChange({ options: [...options, ''], correctIndex });
          }}
        >
          <Icons.add /> {isFull ? `Up to ${max} answers` : 'Add an answer'}
        </Button>
      )}
    </div>
  );
}
