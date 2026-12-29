import {
  cardSchema,
  releaseSchema,
  TEMPLATES,
  themeSchema,
  type ReleaseCard
} from '../contract/card-contract';
import type { CardDraft, CardTheme, ExperienceDraft } from '../contract/card-draft';

const INTERACTIVE = new Set<CardDraft['type']>(['quiz', 'scenario', 'reflection', 'action_plan']);

const countWords = (value: unknown): number => {
  if (typeof value === 'string') return value.split(/\s+/).filter(Boolean).length;
  if (typeof value !== 'object' || value === null) return 0;
  return Object.values(value).reduce((sum: number, part) => sum + countWords(part), 0);
};

/** Reading at three words a second, plus time to look, or to think and answer. */
export const getCardSeconds = ({ type, content }: CardDraft) =>
  Math.round(countWords(content) / 3) + (INTERACTIVE.has(type) ? 15 : 5);

export const getTotalSeconds = (cards: CardDraft[]) =>
  cards.reduce((sum, card) => sum + getCardSeconds(card), 0);

/** Trims text, and leaves out optional text that is empty. */
function tidy(value: unknown): unknown {
  if (typeof value === 'string') return value.trim();
  if (Array.isArray(value)) return value.map(tidy);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .map(([key, part]) => [key, tidy(part)] as const)
      .filter(([key, part]) => part !== '' || !['eyebrow', 'body'].includes(key))
  );
}

/** The card as the app would receive it. Not valid until every problem is fixed. */
const toReleaseCard = (card: CardDraft, position: number) => ({
  id: card.id,
  type: card.type,
  templateId: TEMPLATES[card.type],
  position,
  content: tidy(card.content),
  visual: card.visual && { type: 'image', ...(tidy(card.visual) as object) },
  animation: card.animation,
  chapterStyle: card.chapterStyle,
  estimatedSeconds: getCardSeconds(card)
});

const messagesOf = (issues: { message: string }[]) => [
  ...new Set(issues.map(({ message }) => message))
];

/** What still has to be fixed before this card can be published. */
export function getCardProblems(card: CardDraft): string[] {
  const result = cardSchema.safeParse(toReleaseCard(card, 1));
  return result.success ? [] : messagesOf(result.error.issues);
}

export function getThemeProblems(theme: CardTheme): string[] {
  const result = themeSchema.safeParse({ id: 'draft', ...theme });
  return result.success ? [] : messagesOf(result.error.issues);
}

export const countProblemCards = ({ cards }: ExperienceDraft) =>
  cards.filter((card) => getCardProblems(card).length > 0).length;

type ReleaseInfo = {
  id: string;
  releaseId: string;
  version: number;
  bookId: string;
  title: string;
  locale: string;
};

/** The payload for the app. Throws when the draft still has problems. */
export function toRelease({ theme, cards }: ExperienceDraft, info: ReleaseInfo) {
  return releaseSchema.parse({
    ...info,
    schemaVersion: '1.0',
    estimatedSeconds: getTotalSeconds(cards),
    theme: { id: `${info.id}_theme`, ...theme },
    cards: cards.map((card, i) => toReleaseCard(card, i + 1))
  });
}

/** A published card opened for editing: every optional text becomes an empty field. */
export function toDraftCard({ id, type, content, visual, animation, chapterStyle }: ReleaseCard) {
  const fill = (part: object) => ({ eyebrow: '', body: '', ...part });
  return {
    id,
    type,
    content: {
      ...fill(content),
      ...('items' in content && {
        items: content.items.map((item) => ({ ...item, body: item.body ?? '' }))
      })
    },
    visual:
      visual?.type === 'image'
        ? { url: visual.url, altText: visual.altText, placement: visual.placement }
        : null,
    animation,
    chapterStyle
  } as CardDraft;
}
