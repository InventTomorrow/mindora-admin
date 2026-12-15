import type { ExperienceDraft } from '../contract/card-draft';

/** The part of a visual summary a Designer can't change: its cards, their order and their words. */
export const getCardCopy = ({ cards }: ExperienceDraft) =>
  cards.map(({ id, type, content }) => [
    id,
    type,
    // Sorted, so the same words compare equal whatever order the keys came in
    Object.entries(content).toSorted(([a], [b]) => (a < b ? -1 : 1))
  ]);
