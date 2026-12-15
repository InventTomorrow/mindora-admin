'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { StatusLabel } from '@/components/status-label';
import { Button, buttonVariants } from '@/components/ui/button';
import { CARD_TYPE_INFO } from '@/features/experiences/constants/card-types';
import type { CardDraft, CardTheme } from '@/features/experiences/contract/card-draft';
import { CARD_HEIGHT, CARD_WIDTH, CardThumb } from '@/features/experiences/renderer/card-thumb';
import { PhonePreview } from '@/features/experiences/renderer/phone-preview';
import {
  countProblemCards,
  getCardProblems,
  getThemeProblems,
  getTotalSeconds
} from '@/features/experiences/utils/release';
import { plural } from '@/lib/plural';
import { contentQueries } from '../api/queries';
import { useContentAccess } from '../hooks/use-content-access';
import { SectionHeader } from './section-header';

export function VisualSummaryView({ bookId }: { bookId: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId, 'visuals.design');
  const { data: section } = useSuspenseQuery(contentQueries.section(bookId, 'visual-summary'));
  const { cards, theme } = section.value;
  const studio = `/dashboard/books/${bookId}/studio`;
  const problemCards = countProblemCards(section.value);
  const studioLink = canEdit && (
    <Link href={studio} className={buttonVariants()}>
      <Icons.palette /> Open card studio
    </Link>
  );

  return (
    <section aria-label='Visual summary'>
      <SectionHeader
        title='Visual summary'
        description='The book as a run of cards people swipe through on their phone.'
        saved={section}
        book={book}
        lockedReason={lockedReason}
        action={
          cards.length > 0 && (
            <>
              <PhonePreview
                draft={section.value}
                trigger={
                  <Button variant='outline'>
                    <Icons.mobile /> Preview
                  </Button>
                }
              />
              {studioLink}
            </>
          )
        }
      />
      {cards.length === 0 ? (
        <ListEmpty
          icon='cards'
          title='No cards yet'
          description='Most visual summaries open with a hook, explain 5 to 10 ideas and end with a recap.'
          action={studioLink}
        />
      ) : (
        <>
          <div className='mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm'>
            <p className='tabular-nums'>
              {plural(cards.length, 'card')}, about{' '}
              {plural(Math.max(1, Math.round(getTotalSeconds(cards) / 60)), 'minute')}
            </p>
            {problemCards > 0 ? (
              <StatusLabel
                label={`${plural(problemCards, 'card')} to finish`}
                icon='alertCircle'
                tone='warning'
              />
            ) : (
              <StatusLabel label='Every card is complete' icon='circleCheck' tone='success' />
            )}
            {getThemeProblems(theme).length > 0 && (
              <StatusLabel label='The colours are hard to read' icon='alertCircle' tone='warning' />
            )}
          </div>
          <Flatplan cards={cards} theme={theme} href={canEdit ? studio : undefined} />
        </>
      )}
    </section>
  );
}

const THUMB_WIDTH = 148;
const THUMB_HEIGHT = (THUMB_WIDTH * CARD_HEIGHT) / CARD_WIDTH;

/** Every card small and in order, the way magazine editors lay out an issue on one sheet. */
function Flatplan({ cards, theme, href }: { cards: CardDraft[]; theme: CardTheme; href?: string }) {
  return (
    <ol className='flex flex-wrap gap-x-5 gap-y-7'>
      {cards.map((card, i) => (
        <li key={card.id} style={{ width: THUMB_WIDTH }}>
          {href ? (
            <Link
              href={`${href}?card=${encodeURIComponent(card.id)}`}
              className='group focus-visible:ring-ring ring-offset-background block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-offset-4'
            >
              <FlatplanCard card={card} theme={theme} number={i + 1} />
            </Link>
          ) : (
            <FlatplanCard card={card} theme={theme} number={i + 1} />
          )}
        </li>
      ))}
    </ol>
  );
}

function FlatplanCard({
  card,
  theme,
  number
}: {
  card: CardDraft;
  theme: CardTheme;
  number: number;
}) {
  const problems = getCardProblems(card);
  return (
    <>
      <span
        className='ring-border group-hover:ring-foreground/50 block overflow-hidden rounded-lg ring-1'
        // Forty cards cost nothing until they're scrolled to
        style={{ contentVisibility: 'auto', containIntrinsicSize: `auto ${THUMB_HEIGHT}px` }}
      >
        <CardThumb card={card} theme={theme} width={THUMB_WIDTH} />
      </span>
      <span className='mt-2 block text-sm'>
        <span className='text-muted-foreground tabular-nums'>{number}</span>{' '}
        <span className='font-medium'>{CARD_TYPE_INFO[card.type].label}</span>
        <span className='sr-only'>: {card.content.headline || 'no headline yet'}</span>
      </span>
      {problems.length > 0 && (
        <span className='text-warning mt-0.5 flex gap-1 text-sm'>
          <Icons.alertCircle aria-hidden className='mt-0.5 size-4 shrink-0' />
          <span className='min-w-0'>
            {problems[0]}
            {problems.length > 1 && `, and ${problems.length - 1} more`}
          </span>
        </span>
      )}
    </>
  );
}
