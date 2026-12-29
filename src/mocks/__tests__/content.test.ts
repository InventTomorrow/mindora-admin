import { beforeEach, describe, expect, it } from 'vitest';
import type { ContentOverview, ContentSection } from '@/features/book-content/api/types';
import type { SectionName } from '@/features/book-content/schemas/content';
import type { Review, ReviewsResponse } from '@/features/reviews/api/types';
import { resetDb } from '../db';
import { signIn } from './support';

beforeEach(() => resetDb());

const url = (section: SectionName, book = 'book_1') => `/admin/books/${book}/content/${section}`;

describe('book content', () => {
  it('starts empty, and counts what’s there', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const empty = await call<ContentSection<'quiz'>>('GET', url('quiz', 'book_4'));
    expect(empty.body).toMatchObject({ value: { items: [] }, revision: 0, updatedAt: null });
    const { body } = await call<ContentOverview>('GET', '/admin/books/book_1/content');
    expect(body).toEqual({
      visualSummary: { cards: 10, problemCards: 0 },
      summary: { paragraphs: 3 },
      flashcards: { shown: 3, hidden: 1 },
      quiz: { shown: 2, hidden: 0 },
      about: { isComplete: true },
      approved: ['visual-summary', 'summary', 'flashcards', 'quiz', 'about']
    });
    const unfinished = await call<ContentOverview>('GET', '/admin/books/book_3/content');
    expect(unfinished.body.visualSummary).toEqual({ cards: 3, problemCards: 1 });
    expect((await call('GET', '/admin/books/book_1/content/chapters')).status).toBe(404);
  });

  it('saves one part at a time and never over someone else’s work', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const input = { value: { paragraphs: ['First paragraph.', 'Second paragraph.'] }, revision: 1 };
    const saved = await call<ContentSection<'summary'>>('PUT', url('summary'), input);
    expect(saved.body).toMatchObject({ ...input, revision: 2, updatedBy: { name: 'Omar Reyes' } });
    expect((await call('PUT', url('summary'), input)).code).toBe('REVISION_CONFLICT');
    expect(
      (await call('PUT', url('flashcards'), { value: { items: [] }, revision: 1 })).status
    ).toBe(200);
  });

  it('refuses a quiz nobody can answer', async () => {
    const call = await signIn('CONTENT_EDITOR');
    const save = (answers: object) =>
      call('PUT', url('quiz'), {
        revision: 1,
        value: {
          items: [{ id: 'q', question: 'Why?', answers, explanation: 'Because', isActive: true }]
        }
      });
    expect((await save({ options: ['Yes', 'No'], correctIndex: 1 })).status).toBe(200);
    expect((await save({ options: ['Yes', 'No'], correctIndex: -1 })).code).toBe(
      'VALIDATION_FAILED'
    );
    expect((await save({ options: ['Yes', 'Yes'], correctIndex: 0 })).status).toBe(422);
    expect((await save({ options: ['Yes'], correctIndex: 0 })).status).toBe(422);
  });

  it('keeps archived books and books being generated as they are', async () => {
    const call = await signIn('SUPER_ADMIN');
    const input = { value: { paragraphs: [] }, revision: 0 };
    expect((await call('PUT', url('summary', 'book_19'), input)).code).toBe('BOOK_ARCHIVED');
    expect((await call('PUT', url('summary', 'book_7'), input)).code).toBe('BOOK_BUSY');
  });

  it('lets Designers change how cards look, and nothing else', async () => {
    const call = await signIn('DESIGNER');
    const { body } = await call<ContentSection<'visual-summary'>>('GET', url('visual-summary'));
    const { value, revision } = body;
    const visual = { url: 'https://cdn.example.com/a.webp', altText: 'A map', placement: 'top' };
    const [first, ...rest] = value.cards;
    const put = (cards: object[]) =>
      call('PUT', url('visual-summary'), { value: { ...value, cards }, revision });

    const reworded = { ...first, content: { ...first.content, headline: 'Changed' } };
    expect((await put([reworded, ...rest])).code).toBe('COPY_LOCKED');
    expect((await put(rest)).code).toBe('COPY_LOCKED');
    expect((await put(value.cards.toReversed())).code).toBe('COPY_LOCKED');
    expect((await put([{ ...first, visual, animation: 'rise' }, ...rest])).status).toBe(200);
    expect(
      (await call('PUT', url('summary'), { value: { paragraphs: [] }, revision: 1 })).status
    ).toBe(403);
  });
});

describe('reviews', () => {
  it('leave the average when they’re hidden', async () => {
    const call = await signIn('SUPER_ADMIN');
    const list = () => call<ReviewsResponse>('GET', '/admin/reviews?bookId=book_1&pageSize=50');
    const before = (await list()).body;
    expect(before).toMatchObject({ total: 6, visible: 5, average: 4.2 });
    const hidden = await call<Review>('PATCH', '/admin/reviews/review_4', {
      status: 'HIDDEN',
      reason: ' Off topic '
    });
    expect(hidden.body).toMatchObject({ status: 'HIDDEN', hiddenReason: 'Off topic' });
    expect((await list()).body).toMatchObject({ visible: 4, average: 4.5 });
    const shown = await call<Review>('PATCH', '/admin/reviews/review_4', { status: 'VISIBLE' });
    expect(shown.body.hiddenReason).toBeNull();
  });

  it('are moderated by Super Admins only', async () => {
    const call = await signIn('CONTENT_EDITOR');
    expect((await call('GET', '/admin/reviews')).status).toBe(403);
    expect((await call('PATCH', '/admin/reviews/review_1', { status: 'HIDDEN' })).status).toBe(403);
  });
});
