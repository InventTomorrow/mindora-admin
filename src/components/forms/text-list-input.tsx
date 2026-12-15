'use client';

import { useRef, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type TextListInputProps = {
  value: string[];
  onChange: (value: string[]) => void;
  onBlur?: () => void;
  /** Names each input for screen readers: "Included 2". */
  itemLabel: string;
  addLabel: string;
  placeholder?: string;
  maxLength: number;
  maxItems: number;
  readOnly?: boolean;
  isInvalid?: boolean;
};

/** A list of short texts, one input each. Enter starts the next one. */
export function TextListInput({
  value: items,
  onChange,
  onBlur,
  itemLabel,
  addLabel,
  placeholder,
  maxLength,
  maxItems,
  readOnly,
  isInvalid
}: TextListInputProps) {
  const addButton = useRef<HTMLButtonElement>(null);
  const [added, setAdded] = useState(-1);
  const isFull = items.length >= maxItems;

  const add = (index: number) => {
    if (isFull) return;
    setAdded(index);
    onChange(items.toSpliced(index, 0, ''));
  };

  return (
    <div className='flex flex-col gap-2'>
      {items.length > 0 && (
        <ul className='flex flex-col gap-2'>
          {items.map((item, i) => (
            // oxlint-disable-next-line react/no-array-index-key -- plain text, every input controlled
            <li key={i} className='flex items-center gap-1'>
              <Input
                value={item}
                aria-label={`${itemLabel} ${i + 1}`}
                // Points at the empty ones, so the focus lands where the problem is
                aria-invalid={(isInvalid && !item.trim()) || undefined}
                placeholder={placeholder}
                maxLength={maxLength}
                readOnly={readOnly}
                autoComplete='off'
                // Only a row someone has just asked for takes the focus
                // oxlint-disable-next-line jsx-a11y/no-autofocus
                autoFocus={i === added}
                onBlur={onBlur}
                onChange={(e) => onChange(items.with(i, e.target.value))}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                  // Enter starts the next one, as in any list, instead of saving the form
                  e.preventDefault();
                  if (item.trim() && !readOnly) add(i + 1);
                }}
              />
              {!readOnly && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  aria-label={`Remove ${item.trim() || `${itemLabel.toLowerCase()} ${i + 1}`}`}
                  onClick={() => {
                    setAdded(-1);
                    onChange(items.toSpliced(i, 1));
                    addButton.current?.focus();
                  }}
                >
                  <Icons.trash />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!readOnly && (
        <Button
          ref={addButton}
          type='button'
          variant='outline'
          className='self-start'
          // Stays focusable, so removing a row always has somewhere to put the focus
          aria-disabled={isFull}
          onClick={() => add(items.length)}
        >
          <Icons.add /> {isFull ? `Up to ${maxItems}` : addLabel}
        </Button>
      )}
    </div>
  );
}
