import { describe, expect, it } from 'vitest';
import { createCard } from '../../constants/card-types';
import { DEFAULT_THEME } from '../../constants/palettes';
import { CARD_TYPES } from '../../contract/card-contract';
import { experienceDraftSchema, type CardDraft } from '../../contract/card-draft';
import { fromEditor, toEditor } from '../adapter';

const draft = { theme: DEFAULT_THEME, cards: CARD_TYPES.map((type) => createCard(type, type)) };

describe('card studio adapter', () => {
  it('gives back every type of card exactly as it came', () => {
    expect(fromEditor(toEditor(draft, true))).toEqual(draft);
    expect(experienceDraftSchema.parse(draft)).toEqual(draft);
  });

  it('keeps an image, and drops one without an address', () => {
    const visual = { url: 'https://example.com/a.png', altText: 'A chart', placement: 'bottom' };
    const withVisual = (value: object) =>
      fromEditor(
        toEditor(
          { theme: DEFAULT_THEME, cards: [{ ...draft.cards[0], visual: value } as CardDraft] },
          true
        )
      ).cards[0].visual;
    expect(withVisual(visual)).toEqual(visual);
    expect(withVisual({ ...visual, url: ' ' })).toBeNull();
  });

  it('locks the words for a Designer, not the image or animation', () => {
    const quiz = toEditor(draft, false).content.find(({ type }) => type === 'quiz');
    expect(quiz?.readOnly).toEqual({
      eyebrow: true,
      headline: true,
      body: true,
      feedback: true,
      answers: true
    });
  });
});
