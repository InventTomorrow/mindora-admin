import type { AnswersValue } from '@/components/forms/answers-input';
import type { Data } from '@puckeditor/core';
import type { Animation, CardType } from '../contract/card-contract';
import type { CardDraft, CardTheme, DraftOf, ExperienceDraft } from '../contract/card-draft';

/** Where Puck keeps the cards. */
export const CARDS_ZONE = 'root:default-zone';

export type ImageValue = NonNullable<CardDraft['visual']>;
export const NO_IMAGE: ImageValue = { url: '', altText: '', placement: 'top' };

type EditorContent<C> = 'options' extends keyof C
  ? Omit<C, 'options' | 'correctIndex'> & { answers: AnswersValue }
  : C;

/** A card's parts as Puck edits them: one flat object, with the answers and their mark together. */
export type EditorProps = {
  [T in CardType]: EditorContent<DraftOf<T>['content']> & {
    image: ImageValue;
    animation: Animation;
  };
};
export type EditorRoot = { theme: CardTheme };
export type EditorData = Data<EditorProps, EditorRoot>;

export function toProps({ content, visual, animation }: CardDraft) {
  const shared = { image: visual ?? NO_IMAGE, animation };
  if (!('options' in content)) return { ...content, ...shared };
  const { options, correctIndex, ...copy } = content;
  return { ...copy, answers: { options, correctIndex }, ...shared };
}

type AnyProps = { image: ImageValue; animation: Animation; answers?: AnswersValue };

/** The card behind Puck's props, also while Puck is drawing it. */
export function toCard(type: CardType, id: string, props: AnyProps): CardDraft {
  const { image, animation, answers, ...content } = props;
  return {
    id,
    type,
    content: { ...content, ...answers },
    visual: image.url.trim() ? image : null,
    animation
  } as CardDraft;
}

export function toEditor({ theme, cards }: ExperienceDraft, canEditCopy: boolean): EditorData {
  return {
    root: { props: { theme } },
    content: cards.map((card) => {
      const props = toProps(card);
      // Designers change how a card looks, so its words are there to read
      const words = Object.keys(props).filter((key) => key !== 'image' && key !== 'animation');
      return {
        type: card.type,
        props: { id: card.id, ...props },
        ...(!canEditCopy && { readOnly: Object.fromEntries(words.map((key) => [key, true])) })
      };
    }) as EditorData['content']
  };
}

export function fromEditor(data: EditorData): ExperienceDraft {
  const theme = data.root.props?.theme;
  if (!theme) throw new Error('The card editor lost its theme');
  return {
    theme,
    cards: data.content.map(({ type, props: { id, ...props } }) => toCard(type, id, props))
  };
}
