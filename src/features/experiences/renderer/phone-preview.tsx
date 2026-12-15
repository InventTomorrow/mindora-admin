'use client';

import { useState, type ReactElement } from 'react';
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
import { CARD_TYPE_INFO } from '../constants/card-types';
import type { ExperienceDraft } from '../contract/card-draft';
import { CardThemeContext } from './card-parts';
import { CardView } from './card-view';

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
  return (
    <Dialog>
      <DialogTrigger render={trigger} />
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-[26rem]'>
        <DialogHeader>
          <DialogTitle>Preview</DialogTitle>
          <DialogDescription>
            About what a phone shows. Answer and tick things to see how the cards respond.
          </DialogDescription>
        </DialogHeader>
        <Player draft={draft} startAt={startAt} />
      </DialogContent>
    </Dialog>
  );
}

function Player({ draft: { cards, theme }, startAt }: { draft: ExperienceDraft; startAt: number }) {
  const [index, setIndex] = useState(Math.max(0, Math.min(startAt, cards.length - 1)));
  const [responses, setResponses] = useState<Record<string, number[]>>({});
  const card = cards[index];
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
      <Progress
        value={((index + 1) / cards.length) * 100}
        aria-label='Progress through the cards'
      />
      <div
        key={card.id}
        role='group'
        aria-label={`Card ${index + 1} of ${cards.length}, ${CARD_TYPE_INFO[card.type].label}`}
        // A long card scrolls, which the keyboard can only do with the focus on it
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className='focus-visible:ring-ring h-[min(34rem,60dvh)] overflow-y-auto outline-none focus-visible:ring-2'
        style={{ borderRadius: theme.radius, backgroundColor: theme.background }}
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
      <div className='flex items-center justify-between gap-2'>
        <Button
          variant='outline'
          aria-disabled={index === 0}
          className='aria-disabled:opacity-50'
          onClick={() => setIndex((i) => Math.max(i - 1, 0))}
        >
          <Icons.chevronLeft /> Previous
        </Button>
        <p role='status' className='text-muted-foreground text-sm tabular-nums'>
          {index + 1} of {cards.length}
        </p>
        <Button
          variant='outline'
          aria-disabled={index === cards.length - 1}
          className='aria-disabled:opacity-50'
          onClick={() => setIndex((i) => Math.min(i + 1, cards.length - 1))}
        >
          Next <Icons.chevronRight />
        </Button>
      </div>
    </div>
  );
}
