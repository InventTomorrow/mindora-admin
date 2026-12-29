import type { Permission } from '@/lib/permissions';
import type { ContentOverview } from '../api/types';

type Tab = {
  label: string;
  /** After the book's own address. */
  path: string;
  permission?: Permission;
  count?: (overview: ContentOverview) => number;
};

/** In the order readers meet them in the app. */
export const BOOK_TABS: Tab[] = [
  { label: 'Details', path: '' },
  { label: 'About', path: '/about' },
  { label: 'Summary', path: '/summary', count: ({ summary }) => summary.paragraphs },
  {
    label: 'Chapters Summary',
    path: '/chapters-summary',
    count: ({ visualSummary }) => visualSummary.cards
  },
  {
    label: 'Flashcards',
    path: '/flashcards',
    count: ({ flashcards }) => flashcards.shown + flashcards.hidden
  },
  { label: 'Quiz', path: '/quiz', count: ({ quiz }) => quiz.shown + quiz.hidden },
  { label: 'Reviews', path: '/reviews', permission: 'reviews.moderate' }
];
