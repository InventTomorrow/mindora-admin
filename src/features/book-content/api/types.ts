import type { NamedRef } from '@/lib/api-types';
import type { SectionName, SectionValues } from '../schemas/content';

export type ContentSection<S extends SectionName> = {
  value: SectionValues[S];
  revision: number;
  /** Null until someone saves it for the first time. */
  updatedAt: string | null;
  updatedBy: NamedRef | null;
  /** Who wrote what's there now. Null while nothing was. */
  writtenBy: 'AI' | 'USER' | null;
  /** Sample words, used until the AI is connected. */
  isPlaceholder: boolean;
  /** Any change takes it away again. */
  approval: { at: string; by: NamedRef | null } | null;
};

/** How far along each part of the book is, for the tabs. */
export type ContentOverview = {
  visualSummary: { cards: number; problemCards: number };
  summary: { paragraphs: number };
  flashcards: { shown: number; hidden: number };
  quiz: { shown: number; hidden: number };
  about: { isComplete: boolean };
  /** The parts someone has approved the way they are now. */
  approved: SectionName[];
};
