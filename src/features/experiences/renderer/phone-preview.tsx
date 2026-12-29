'use client';

import { useRef, useState, type ReactElement } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { CARD_TYPE_INFO } from '../constants/card-types';
import type { ExperienceDraft } from '../contract/card-draft';
import { CardThemeContext } from './card-parts';
import { CardView } from './card-view';

// Card area on a 390 × 844 handset, after the reader's insets and controls.
export const readingCardFrame = 'aspect-[358/610] w-full overflow-y-auto';

/** The summary as a reader goes through it: one card at a time, with answers that respond. */
export function PhonePreview({
  draft,
  trigger,
  startAt = 0
}: {
  draft: ExperienceDraft;
  trigger: ReactElement;
  startAt?: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[29rem]'>
        <DialogHeader>
          <DialogTitle>Preview</DialogTitle>
          <DialogDescription>Read through the cards and try their interactions.</DialogDescription>
        </DialogHeader>
        <ReadingCardPlayer draft={draft} startAt={startAt} onFinish={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function ReadingCardPlayer({
  draft: { cards, theme },
  startAt = 0,
  onFinish
}: {
  draft: ExperienceDraft;
  startAt?: number;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(Math.max(0, Math.min(startAt, cards.length - 1)));
  const [responses, setResponses] = useState<Record<string, number[]>>({});
  const touchStart = useRef<{ x: number; y: number }>(null);
  const card = cards[index];
  if (!card) return <p className='text-muted-foreground'>No chapter cards yet.</p>;
  const last = index === cards.length - 1;
  const respond = (choice: number) =>
    setResponses((all) => {
      const before = all[card.id] ?? [];
      // Tasks switch on and off; an answer is given once
      const after =
        card.type !== 'action_plan'
          ? [choice]
          : before.includes(choice)
            ? before.filter((task) => task !== choice)
            : [...before, choice];
      return { ...all, [card.id]: after };
    });

  return (
    <div className='flex flex-col gap-3'>
      <div className='space-y-2'>
        <p role='status' className='text-sm font-semibold tabular-nums'>
          Card {index + 1} of {cards.length}
        </p>
        <Progress value={((index + 1) / cards.length) * 100} aria-label='Cards viewed' />
      </div>
      <div
        key={card.id}
        role='group'
        aria-label={`Card ${index + 1} of ${cards.length}, ${CARD_TYPE_INFO[card.type].label}`}
        // A long card scrolls, which the keyboard can only do with the focus on it
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={card.type === 'concept' && card.chapterStyle ? undefined : 0}
        className={cn(
          readingCardFrame,
          'focus-visible:ring-ring touch-pan-y outline-none focus-visible:ring-2'
        )}
        style={{ borderRadius: theme.radius, backgroundColor: theme.background }}
        onTouchStart={({ touches }) => {
          const touch = touches[0];
          touchStart.current = touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
        onTouchEnd={({ changedTouches }) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start) return;
          const { clientX, clientY } = changedTouches[0];
          const distance = clientX - start.x;
          if (Math.abs(distance) < Math.max(48, Math.abs(clientY - start.y) * 1.5)) return;
          setIndex((current) =>
            Math.min(cards.length - 1, Math.max(0, current + (distance < 0 ? 1 : -1)))
          );
        }}
      >
        <CardThemeContext value={theme}>
          <CardView
            card={card}
            response={responses[card.id]}
            onRespond={respond}
            style={{ minHeight: '100%' }}
          />
        </CardThemeContext>
      </div>
      <div className='grid grid-cols-2 gap-3'>
        <Button
          variant='outline'
          disabled={index === 0}
          className='min-h-14 rounded-xl'
          onClick={() => setIndex((i) => Math.max(i - 1, 0))}
        >
          <Icons.chevronLeft /> Previous
        </Button>
        <Button
          className='min-h-14 rounded-xl'
          onClick={last ? onFinish : () => setIndex(index + 1)}
        >
          {last ? (
            <>
              Finish <Icons.check />
            </>
          ) : (
            <>
              Next <Icons.chevronRight />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
