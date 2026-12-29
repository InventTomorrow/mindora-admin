import * as z from 'zod';
import type { ContentOverview, ContentSection } from '@/features/book-content/api/types';
import {
  SECTION_SCHEMAS,
  type SectionName,
  type SectionValues
} from '@/features/book-content/schemas/content';
import { DEFAULT_THEME } from '@/features/experiences/constants/palettes';
import type { ExperienceDraft } from '@/features/experiences/contract/card-draft';
import { getCardCopy } from '@/features/experiences/utils/card-copy';
import { countProblemCards } from '@/features/experiences/utils/release';
import { can } from '@/lib/permissions';
import { getDb, type BookContentRecord, type BookRecord, type SectionRecord } from '../db';
import { MockHttpError, notFound, parseBody, type MockRoute } from '../http';
import { findBook, toUserRef } from './books';

const EMPTY: SectionValues = {
  'visual-summary': { theme: DEFAULT_THEME, cards: [] },
  summary: { paragraphs: [] },
  flashcards: { items: [] },
  quiz: { items: [] },
  about: { introduction: '', mainIdeas: [], learnings: [], audience: '' }
};

const contentOf = (bookId: string): BookContentRecord => getDb().content.get(bookId) ?? {};

const valueOf = <S extends SectionName>(content: BookContentRecord, name: S) =>
  (content[name]?.value ?? EMPTY[name]) as SectionValues[S];

function findSection(name: string): SectionName {
  if (!Object.hasOwn(SECTION_SCHEMAS, name)) throw notFound('part of the book');
  return name as SectionName;
}

const toSection = (name: SectionName, record?: SectionRecord): ContentSection<SectionName> => ({
  value: record?.value ?? EMPTY[name],
  revision: record?.revision ?? 0,
  updatedAt: record?.updatedAt ?? null,
  updatedBy: toUserRef(record?.updatedById ?? null),
  writtenBy: record?.writtenBy ?? null,
  isPlaceholder: record?.isPlaceholder ?? false,
  approval: record?.approval
    ? { at: record.approval.at, by: toUserRef(record.approval.byId) }
    : null
});

const SECTION_NAMES = Object.keys(SECTION_SCHEMAS) as SectionName[];

function isEmpty(value: SectionValues[SectionName]) {
  if ('cards' in value) return value.cards.length === 0;
  if ('items' in value) return value.items.length === 0;
  return Object.values(value).every((part) => part.length === 0);
}

function assertCanEdit(book: BookRecord) {
  if (book.status === 'ARCHIVED') {
    throw new MockHttpError(409, 'BOOK_ARCHIVED', 'Restore this book before editing it');
  }
  if (book.status === 'GENERATING') {
    throw new MockHttpError(409, 'BOOK_BUSY', 'Wait for the AI to finish, then edit');
  }
}

function assertRevision(revision: number, current: ContentSection<SectionName>) {
  if (revision === current.revision) return;
  throw new MockHttpError(409, 'REVISION_CONFLICT', 'Someone else saved this first', {
    updatedBy: current.updatedBy,
    updatedAt: current.updatedAt
  });
}

/** The book follows its parts: approved when all of them are, a draft again when one changes. */
function updateBookStatus(book: BookRecord, content: BookContentRecord) {
  if (book.status !== 'DRAFT' && book.status !== 'APPROVED') return;
  const isApproved = SECTION_NAMES.every((name) => content[name]?.approval);
  book.status = isApproved ? 'APPROVED' : 'DRAFT';
}

/** Designers change how cards look. Which cards there are, and what they say, belongs to Editors. */
function assertOnlyDesignChanged(before: ExperienceDraft, after: ExperienceDraft) {
  if (JSON.stringify(getCardCopy(before)) !== JSON.stringify(getCardCopy(after))) {
    throw new MockHttpError(
      403,
      'COPY_LOCKED',
      'Designers can change colours, images and motion. Ask an Editor to change the words'
    );
  }
}

const countShown = (items: { isActive: boolean }[]) => {
  const shown = items.filter((item) => item.isActive).length;
  return { shown, hidden: items.length - shown };
};

export const contentRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/books/:id/content',
    handle: ({ params }): ContentOverview => {
      const content = contentOf(findBook(params.id).id);
      const experience = valueOf(content, 'visual-summary');
      const about = valueOf(content, 'about');
      return {
        visualSummary: {
          cards: experience.cards.length,
          problemCards: countProblemCards(experience)
        },
        summary: { paragraphs: valueOf(content, 'summary').paragraphs.length },
        flashcards: countShown(valueOf(content, 'flashcards').items),
        quiz: countShown(valueOf(content, 'quiz').items),
        about: { isComplete: Object.values(about).every((part) => part.length > 0) },
        approved: SECTION_NAMES.filter((name) => content[name]?.approval)
      };
    }
  },
  {
    method: 'GET',
    path: '/admin/books/:id/content/:section',
    handle: ({ params }) => {
      const name = findSection(params.section);
      return toSection(name, contentOf(findBook(params.id).id)[name]);
    }
  },
  {
    method: 'PUT',
    path: '/admin/books/:id/content/:section',
    permission: 'visuals.design',
    handle: ({ params, body, user }) => {
      const book = findBook(params.id);
      const name = findSection(params.section);
      const canWrite = can(user.role, 'books.manage');
      if (!canWrite && name !== 'visual-summary') {
        throw new MockHttpError(403, 'PERMISSION_DENIED', 'Your role can’t do this');
      }
      const envelope = parseBody(z.object({ value: z.unknown(), revision: z.int() }), body);
      const value = parseBody<SectionValues[SectionName]>(SECTION_SCHEMAS[name], envelope.value);

      assertCanEdit(book);
      const content = contentOf(book.id);
      const current = toSection(name, content[name]);
      assertRevision(envelope.revision, current);
      if (!canWrite) {
        assertOnlyDesignChanged(valueOf(content, 'visual-summary'), value as ExperienceDraft);
      }

      const updatedAt = new Date().toISOString();
      const record = {
        value,
        revision: current.revision + 1,
        updatedAt,
        updatedById: user.id,
        writtenBy: 'USER',
        isPlaceholder: false,
        approval: null
      } as SectionRecord;
      const next = { ...content, [name]: record };
      getDb().content.set(book.id, next);
      updateBookStatus(book, next);
      // Not the book's revision: its details form saves separately
      Object.assign(book, { updatedAt, updatedById: user.id });
      return toSection(name, record);
    }
  },
  {
    method: 'POST',
    path: '/admin/books/:id/content/:section/approve',
    permission: 'content.approve',
    handle: ({ params, body, user }) => {
      const book = findBook(params.id);
      const name = findSection(params.section);
      const { revision } = parseBody(z.object({ revision: z.int() }), body);
      assertCanEdit(book);
      const content = contentOf(book.id);
      const record = content[name];
      if (!record || isEmpty(record.value)) {
        throw new MockHttpError(409, 'NOTHING_TO_APPROVE', 'There is nothing here to approve yet');
      }
      // Approval is for what the person saw, not for a newer version
      assertRevision(revision, toSection(name, record));
      if (name === 'visual-summary' && countProblemCards(valueOf(content, name)) > 0) {
        throw new MockHttpError(
          409,
          'CARDS_INCOMPLETE',
          'Finish the cards that still need something, then approve'
        );
      }
      record.approval = { at: new Date().toISOString(), byId: user.id };
      updateBookStatus(book, content);
      return toSection(name, record);
    }
  }
];
