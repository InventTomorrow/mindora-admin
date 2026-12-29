'use client';

import { useState, type CSSProperties } from 'react';
import { Icons } from '@/components/icons';
import { contrast } from '@/lib/contrast';
import { cn } from '@/lib/utils';
import { IMAGE_URL, type CardType, type ChapterStyle } from '../contract/card-contract';
import type { CardDraft, DraftOf } from '../contract/card-draft';
import {
  CardCopy,
  cardFont,
  CardText,
  CardThemeContext,
  MarkedRow,
  Panel,
  Tag,
  useCardTheme,
  type CardCopyText
} from './card-parts';
import { barGeometry, formatValue } from './chart';
import { chapterBackground, chapterFonts } from './chapter-appearance';
import styles from './card-view.module.css';

type ContentOf<T extends CardType> = Omit<DraftOf<T>['content'], keyof CardCopyText> & CardCopyText;
type ViewOf<T extends CardType> = T extends CardType
  ? { type: T; content: ContentOf<T>; visual: CardDraft['visual']; chapterStyle?: ChapterStyle }
  : never;
/** A card as it's drawn. Every `CardDraft` fits. */
export type CardViewData = ViewOf<CardType>;

/** What the reader answered or ticked. Without `onRespond` the card is only a picture of itself. */
type Response = { response?: number[]; onRespond?: (index: number) => void };

/** One card, drawn the way the app draws it on a phone. Reads its colours from the context. */
export function CardView({
  card,
  response,
  onRespond,
  style
}: Response & { card: CardViewData; style?: CSSProperties }) {
  const theme = useCardTheme();
  const { background, radius, spacing } = theme;
  const { visual } = card;
  // Permit local uploads in the development preview. Publishing still requires HTTPS.
  const localImage =
    process.env.NODE_ENV === 'development' &&
    visual &&
    /^http:\/\/localhost:\d+\/api\/(?:mock-uploads|v1\/images)\/[a-f0-9-]+(?:\.webp)?$/i.test(
      visual.url
    );
  const image = visual && (IMAGE_URL.test(visual.url) || localImage) && (
    <CardImage key={visual.url} {...visual} />
  );
  if (card.type === 'concept' && card.chapterStyle) {
    const { background, foreground, fontSize, fontStyle, fontFamily, gradient } = card.chapterStyle;
    return (
      <CardThemeContext value={{ ...theme, background, foreground }}>
        <div
          className={cn(
            cardFont.className,
            'flex h-full min-h-0 flex-col gap-4 overflow-hidden p-5'
          )}
          style={{
            ...style,
            background: chapterBackground(card.chapterStyle),
            borderRadius: radius,
            fontFamily: chapterFonts[fontFamily ?? 'inter'].css
          }}
        >
          <div className='line-clamp-3 shrink-0'>
            <CardText as='h3' variant='headline'>
              {card.content.headline}
            </CardText>
          </div>
          <div
            role='region'
            aria-label='Chapter details'
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- long text scrolls from the keyboard
            tabIndex={0}
            className={cn(
              'focus-visible:ring-ring min-h-0 flex-1 overflow-y-auto overscroll-y-contain pe-[5px] pb-2 outline-none focus-visible:ring-2 focus-visible:ring-inset',
              styles.details
            )}
            style={
              {
                backgroundColor: gradient ? undefined : background,
                '--chapter-thumb': `color-mix(in srgb, ${foreground} 48%, transparent)`
              } as CSSProperties
            }
          >
            <CardText
              style={{
                fontSize,
                lineHeight: Math.ceil(fontSize * 1.5) + 'px',
                fontStyle: fontStyle.endsWith('italic') ? 'italic' : 'normal',
                fontWeight: fontStyle.startsWith('bold') ? 700 : 400
              }}
            >
              {card.content.body}
            </CardText>
          </div>
        </div>
      </CardThemeContext>
    );
  }
  return (
    <div
      className={cardFont.className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        gap: spacing,
        padding: spacing * 1.25,
        borderRadius: radius,
        backgroundColor: background,
        textAlign: 'left',
        ...style
      }}
    >
      {visual?.placement === 'top' && image}
      <CardContent card={card} response={response} onRespond={onRespond} />
      {visual?.placement === 'bottom' && image}
    </div>
  );
}

function CardContent({ card, response, onRespond }: Response & { card: CardViewData }) {
  switch (card.type) {
    case 'hook':
      return <CardCopy copy={card.content} hero />;
    case 'concept':
      return <CardCopy copy={card.content} />;
    case 'comparison':
    case 'mindset_shift':
      return <Panels content={card.content} filledIndex={1} />;
    case 'framework':
      return <Panels content={card.content} />;
    case 'process':
      return (
        <>
          <CardCopy copy={card.content} />
          {card.content.items.map((item, i) => (
            // oxlint-disable-next-line react/no-array-index-key -- the number is its identity
            <MarkedRow key={i} mark={String(i + 1)} {...item} />
          ))}
        </>
      );
    case 'case_study':
      return (
        <>
          <Tag label={card.content.verified ? 'Verified case' : 'Hypothetical example'} />
          <CardCopy copy={card.content} />
        </>
      );
    case 'data_insight':
      return <Chart content={card.content} />;
    case 'scenario':
    case 'quiz':
      return <Quiz content={card.content} picked={response?.[0]} onRespond={onRespond} />;
    case 'reflection':
      return <Reflection content={card.content} />;
    case 'action_plan':
      return <Checklist content={card.content} done={response ?? []} onRespond={onRespond} />;
    case 'recap':
      return (
        <>
          <CardCopy copy={card.content} />
          {card.content.takeaways.map((takeaway, i) => (
            // oxlint-disable-next-line react/no-array-index-key -- the number is its identity
            <MarkedRow key={i} mark={String(i + 1)} label={takeaway} />
          ))}
        </>
      );
  }
}

function CardImage({ url, altText }: NonNullable<CardDraft['visual']>) {
  const { radius } = useCardTheme();
  const [hasFailed, setHasFailed] = useState(false);
  if (hasFailed) {
    return (
      <Panel>
        <CardText variant='small'>{altText || 'This image didn’t load'}</CardText>
      </Panel>
    );
  }
  return (
    // oxlint-disable-next-line nextjs/no-img-element -- any https host, and never sent through ours
    <img
      src={url}
      alt={altText}
      referrerPolicy='no-referrer'
      loading='lazy'
      draggable={false}
      onError={() => setHasFailed(true)}
      style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: radius }}
    />
  );
}

function Panels({
  content,
  filledIndex
}: {
  content: ContentOf<'framework'>;
  filledIndex?: number;
}) {
  return (
    <>
      <CardCopy copy={content} />
      {content.items.map(({ label, body }, i) => {
        const isFilled = i === filledIndex;
        return (
          // oxlint-disable-next-line react/no-array-index-key -- plain text in a fixed order
          <Panel key={i} filled={isFilled}>
            <CardText variant='label' onAccent={isFilled}>
              {label}
            </CardText>
            {body && <CardText onAccent={isFilled}>{body}</CardText>}
          </Panel>
        );
      })}
    </>
  );
}

function Chart({ content }: { content: ContentOf<'data_insight'> }) {
  const { accent, background, foreground } = useCardTheme();
  const fill = contrast(accent, background) >= 3 ? accent : foreground;
  const bars = barGeometry(
    content.points.map((point) => point.value ?? 0),
    content.unit
  );
  return (
    <>
      <CardCopy copy={content} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {content.points.map(({ label, value }, i) => (
          // oxlint-disable-next-line react/no-array-index-key -- plain text in a fixed order
          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'baseline',
                justifyContent: 'space-between',
                columnGap: 12
              }}
            >
              <CardText as='span'>{label}</CardText>
              <CardText as='span' variant='label'>
                {value === null ? '' : formatValue(value, content.unit)}
              </CardText>
            </div>
            <div
              aria-hidden
              style={{
                position: 'relative',
                height: 12,
                borderRadius: 4,
                overflow: 'hidden',
                backgroundColor: `${foreground}1F`
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  insetBlock: 0,
                  left: `${bars[i].start}%`,
                  width: `${bars[i].width}%`,
                  borderRadius: 4,
                  backgroundColor: fill
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <CardText variant='small'>Source: {content.source}</CardText>
    </>
  );
}

function Quiz({
  content,
  picked,
  onRespond
}: {
  content: ContentOf<'quiz'>;
  picked?: number;
  onRespond?: (index: number) => void;
}) {
  const { foreground, radius, spacing } = useCardTheme();
  const isAnswered = picked !== undefined;
  return (
    <>
      <CardCopy copy={content} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {content.options.map((option, i) => {
          const isCorrect = isAnswered && i === content.correctIndex;
          const isWrong = isAnswered && i === picked && !isCorrect;
          const result = isCorrect ? 'Correct answer' : isWrong ? 'Your answer' : null;
          const Mark = isCorrect ? Icons.check : Icons.close;
          return (
            <Choice
              // oxlint-disable-next-line react/no-array-index-key -- plain text in a fixed order
              key={i}
              onClick={isAnswered ? undefined : onRespond && (() => onRespond(i))}
              style={{
                display: 'flex',
                width: '100%',
                minHeight: 56,
                alignItems: 'center',
                gap: 12,
                padding: spacing,
                borderRadius: radius,
                border: `${result ? 2 : 1}px solid ${result ? foreground : `${foreground}66`}`
              }}
            >
              <span style={{ flex: 1, minWidth: 0 }}>
                <CardText as='span'>{option}</CardText>
                {result && (
                  <CardText as='span' variant='small'>
                    {result}
                  </CardText>
                )}
              </span>
              {result && <Mark aria-hidden size={20} color={foreground} />}
            </Choice>
          );
        })}
      </div>
      <div role={onRespond && 'status'}>
        {isAnswered && (
          <Panel filled>
            <CardText variant='label' onAccent>
              {picked === content.correctIndex ? 'Correct' : 'Not quite'}
            </CardText>
            <CardText onAccent>{content.feedback}</CardText>
          </Panel>
        )}
      </div>
    </>
  );
}

function Reflection({ content }: { content: ContentOf<'reflection'> }) {
  const { accent, spacing } = useCardTheme();
  return (
    <>
      <CardCopy copy={content} />
      {content.prompts.map((prompt, i) => (
        <div
          // oxlint-disable-next-line react/no-array-index-key -- plain text in a fixed order
          key={i}
          style={{ paddingLeft: spacing, borderLeft: `3px solid ${accent}` }}
        >
          <CardText variant='label'>{prompt}</CardText>
        </div>
      ))}
    </>
  );
}

function Checklist({
  content,
  done,
  onRespond
}: {
  content: ContentOf<'action_plan'>;
  done: number[];
  onRespond?: (index: number) => void;
}) {
  const { accent, accentForeground, foreground } = useCardTheme();
  return (
    <>
      <CardCopy copy={content} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {content.tasks.map((task, i) => {
          const isDone = done.includes(i);
          return (
            <Choice
              // oxlint-disable-next-line react/no-array-index-key -- plain text in a fixed order
              key={i}
              isChecked={isDone}
              onClick={onRespond && (() => onRespond(i))}
              style={{
                display: 'flex',
                width: '100%',
                minHeight: 48,
                alignItems: 'center',
                gap: 12,
                padding: '8px 0'
              }}
            >
              <span
                aria-hidden
                style={{
                  display: 'flex',
                  flexShrink: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: `2px solid ${isDone ? accent : foreground}`,
                  backgroundColor: isDone ? accent : undefined
                }}
              >
                {isDone && <Icons.check size={18} stroke={3} color={accentForeground} />}
              </span>
              <CardText as='span' style={{ flex: 1, minWidth: 0 }}>
                {task}
              </CardText>
            </Choice>
          );
        })}
      </div>
    </>
  );
}

/** A button in the preview, and plain text everywhere the card is only shown. */
function Choice({
  onClick,
  isChecked,
  style,
  children
}: {
  onClick?: () => void;
  isChecked?: boolean;
  style: CSSProperties;
  children: React.ReactNode;
}) {
  if (!onClick) return <div style={style}>{children}</div>;
  return (
    <button
      type='button'
      role={isChecked === undefined ? undefined : 'checkbox'}
      aria-checked={isChecked}
      onClick={onClick}
      style={{ textAlign: 'left', cursor: 'pointer', ...style }}
    >
      {children}
    </button>
  );
}
