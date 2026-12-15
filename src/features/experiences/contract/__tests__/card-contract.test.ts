import { describe, expect, it } from 'vitest';
import { createCard } from '../../constants/card-types';
import { CARD_PALETTES } from '../../constants/palettes';
import { getCardProblems, getThemeProblems, toDraftCard, toRelease } from '../../utils/release';
import { CARD_TYPES, cardSchema, releaseSchema, themeSchema } from '../card-contract';
import { cardDraftSchema } from '../card-draft';
import fixtures from '../card-fixtures.json';

const info = {
  id: 'exp_1',
  releaseId: 'rel_1',
  version: 1,
  bookId: 'book_1',
  title: 'A book',
  locale: 'en'
};
const cards = fixtures.cards.map((card) => cardSchema.parse(card));

describe('card contract', () => {
  it('accepts the release the app is tested with, one card of every type', () => {
    expect(releaseSchema.parse(fixtures).cards.map((card) => card.type)).toEqual([...CARD_TYPES]);
  });

  it('returns every card unchanged after editing', () => {
    const draft = { theme: fixtures.theme, cards: cards.map(toDraftCard) };
    for (const card of draft.cards) expect(cardDraftSchema.parse(card)).toEqual(card);
    const release = toRelease(draft, info);
    expect(release.cards.map((card) => card.content)).toEqual(
      fixtures.cards.map((card) => card.content)
    );
  });

  it('lets a new card be saved, and says what it still needs', () => {
    for (const type of CARD_TYPES) {
      const card = createCard(type, `new_${type}`);
      expect(cardDraftSchema.safeParse(card).success, type).toBe(true);
      expect(getCardProblems(card), type).toContain('Add a headline');
    }
  });

  it('refuses what the app can’t show', () => {
    const quiz = toDraftCard(cards[9]);
    if (quiz.type !== 'quiz') throw new Error('The tenth fixture should be the quiz');
    const withContent = (content: Partial<typeof quiz.content>) =>
      getCardProblems({ ...quiz, content: { ...quiz.content, ...content } });
    expect(withContent({})).toEqual([]);
    expect(withContent({ correctIndex: -1 })).toEqual(['Mark the correct answer']);
    expect(withContent({ correctIndex: 3 })).toEqual(['Mark the correct answer']);
    expect(withContent({ options: ['Same', 'Same '] })).toEqual(['Make every answer different']);

    const image = (url: string, altText = 'A boat') =>
      getCardProblems({ ...quiz, visual: { url, altText, placement: 'top' } });
    expect(image('https://cdn.example.com/a.webp')).toEqual([]);
    expect(image('http://cdn.example.com/a.webp')).toHaveLength(1);
    expect(image('https://good.example@evil.example/a.webp')).toHaveLength(1);
    expect(image('javascript:alert(1)')).toHaveLength(1);
    expect(image('https://cdn.example.com/a.webp', ' ')).toHaveLength(1);
  });

  it('needs readable colours, which every ready-made palette has', () => {
    for (const { id, theme } of CARD_PALETTES) {
      expect(themeSchema.safeParse({ id, ...theme }).success, id).toBe(true);
    }
    const [{ theme }] = CARD_PALETTES;
    expect(getThemeProblems({ ...theme, foreground: theme.background })).toHaveLength(1);
  });
});
