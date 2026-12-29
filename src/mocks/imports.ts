import type { SectionName } from '@/features/book-content/schemas/content';
import { IMPORT_STAGES, type BookImport, type ImportStage } from '@/features/imports/api/types';
import { extensionOf } from '@/features/imports/schemas/import';
import { readFileName } from '@/features/imports/utils/book-name';
import { bookPath } from '@/lib/catalog-paths';
import { catalogSlug, getDb, newId, type ImportRecord, type SectionRecord } from './db';
import { writeDraft } from './draft-writer';
import { notifyUsers } from './notify-users';

/**
 * Stands in for the server's upload storage, job queue and AI. Nothing runs in the background:
 * every request first works out what would have happened by now.
 */
export const GENERATION_MS = Number(process.env.MOCK_GENERATION_MS ?? 28_000);
const WORKERS = 2;

/** Where each stage ends, as a share of the whole job, and the parts of the book it writes. */
const STAGES: Record<ImportStage, { end: number; writes: SectionName[] }> = {
  READING: { end: 0.2, writes: [] },
  SUMMARY: { end: 0.45, writes: ['summary', 'about'] },
  CARDS: { end: 0.8, writes: ['visual-summary'] },
  PRACTICE: { end: 1, writes: ['flashcards', 'quiz'] }
};

/** A file name with one of these in it shows what people see when something goes wrong. */
const FAILURES = [
  {
    name: /scanned/i,
    isLasting: true,
    message: 'These pages are pictures, so there is no text to read. Upload a version with text.'
  },
  { name: /fails/i, isLasting: false, message: 'The AI stopped before it finished. Try again.' }
];

const SIGNATURES: Record<string, (head: Uint8Array) => boolean> = {
  pdf: (head) => String.fromCharCode(...head.slice(0, 5)) === '%PDF-',
  // EPUB files are ZIP archives
  epub: (head) => head[0] === 0x50 && head[1] === 0x4b,
  txt: (head) => !head.includes(0)
};

const iso = (time: number) => new Date(time).toISOString();
const bookOf = (item: ImportRecord) => getDb().books.find((book) => book.id === item.bookId);
const waitingInLine = () =>
  getDb()
    .imports.filter(({ status }) => status === 'QUEUED')
    .toSorted((a, b) => a.queuedAt - b.queuedAt);

/** What the storage found when the bytes came in. False when nobody is waiting for this file. */
export function receiveFile(id: string, file: { size: number; head: Uint8Array }) {
  const item = getDb().imports.find((candidate) => candidate.id === id);
  if (item?.status !== 'UPLOADING') return false;
  const isGenuine = SIGNATURES[extensionOf(item.fileName)]?.(file.head.slice(0, 1024)) ?? false;
  item.received = { size: file.size, isGenuine };
  return true;
}

function findOrAddAuthor(name: string) {
  const { authors } = getDb();
  const known = authors.find((author) => author.name.toLowerCase() === name.toLowerCase());
  if (known) return known.id;
  const id = newId('author');
  authors.push({
    id,
    name,
    bio: null,
    websiteUrl: null,
    profileImageUrl: null,
    eraStartYear: null,
    eraEndYear: null,
    isAlive: null,
    nationality: null,
    updatedAt: iso(Date.now())
  });
  return id;
}

/** The whole file is here: makes the book and puts it in line. */
export function enqueue(item: ImportRecord) {
  const db = getDb();
  if (!item.received?.isGenuine || item.received.size !== item.size) {
    item.status = 'FAILED';
    item.error = {
      message: item.received?.isGenuine
        ? 'Part of the file went missing on the way. Upload it again.'
        : `This file isn’t really ${extensionOf(item.fileName) === 'txt' ? 'text' : `a ${extensionOf(item.fileName).toUpperCase()}`}, or it’s damaged.`,
      canRetry: false
    };
    return;
  }

  const { title, author } = readFileName(item.fileName);
  const same = db.books.find((book) => book.title.toLowerCase() === title.toLowerCase());
  const now = iso(Date.now());
  const bookId = newId('book');
  db.books.push({
    id: bookId,
    slug: catalogSlug(title, 'book', db.books),
    title,
    subtitle: null,
    authorIds: author ? [findOrAddAuthor(author)] : [],
    edition: null,
    isbn: null,
    language: 'en',
    coverUrl: null,
    description: null,
    difficulty: null,
    audience: null,
    readingMinutes: null,
    status: 'GENERATING',
    intake: 'FILE',
    primaryCategoryId: null,
    secondaryCategoryIds: [],
    tagIds: [],
    assignedEditorId: item.userId,
    hasEvidence: true,
    // An Editor says they have the rights; a Super Admin's word settles it
    hasRights: db.adminUsers.find(({ id }) => id === item.userId)?.role === 'SUPER_ADMIN',
    revision: 1,
    createdAt: now,
    updatedAt: now,
    updatedById: item.userId
  });
  Object.assign(item, {
    status: 'QUEUED',
    bookId,
    duplicateOf: same ? { id: same.id, name: same.title } : null,
    queuedAt: Date.now()
  });
}

export function retry(item: ImportRecord) {
  Object.assign(item, { status: 'QUEUED', queuedAt: Date.now(), error: null });
  const book = bookOf(item);
  if (book) book.status = 'GENERATING';
}

/** An unfinished book goes with its upload. A finished one stays in the library. */
export function remove(item: ImportRecord) {
  const db = getDb();
  if (item.bookId && (item.status === 'QUEUED' || item.status === 'PROCESSING')) {
    db.books = db.books.filter((book) => book.id !== item.bookId);
    db.content.delete(item.bookId);
  }
  db.imports = db.imports.filter((other) => other !== item);
}

/** Starts, advances and finishes jobs, each at the moment it would really have happened. */
export function runImports(now = Date.now()) {
  let clock = 0;
  for (;;) {
    const running = getDb().imports.filter(({ status }) => status === 'PROCESSING');
    for (const item of waitingInLine().slice(0, Math.max(WORKERS - running.length, 0))) {
      Object.assign(item, { status: 'PROCESSING', startedAt: Math.max(item.queuedAt, clock) });
      running.push(item);
    }
    const next = running.toSorted((a, b) => a.startedAt - b.startedAt)[0];
    if (!next || next.startedAt + GENERATION_MS > now) {
      for (const item of running) writeFinishedStages(item, now);
      return;
    }
    clock = next.startedAt + GENERATION_MS;
    finish(next, clock);
  }
}

const doneBy = (item: ImportRecord, now: number) =>
  Math.min((now - item.startedAt) / GENERATION_MS, 1);

function writeFinishedStages(item: ImportRecord, now: number) {
  const book = bookOf(item);
  if (!book) return;
  const { sections } = writeDraft(book.title);
  const content = getDb().content.get(book.id) ?? {};
  for (const stage of IMPORT_STAGES) {
    const { end, writes } = STAGES[stage];
    if (doneBy(item, now) < end) break;
    for (const name of writes) {
      if (content[name]) continue;
      const record = {
        value: sections[name],
        revision: 1,
        updatedAt: iso(item.startedAt + GENERATION_MS * end),
        updatedById: null,
        writtenBy: 'AI',
        isPlaceholder: true,
        approval: null
      } as SectionRecord;
      Object.assign(content, { [name]: record });
    }
  }
  getDb().content.set(book.id, content);
}

function finish(item: ImportRecord, at: number) {
  const book = bookOf(item);
  item.attempts += 1;
  const failure = FAILURES.find(({ name }) => name.test(item.fileName));
  if (failure && (failure.isLasting || item.attempts === 1)) {
    item.status = 'FAILED';
    item.error = { message: failure.message, canRetry: !failure.isLasting };
    // Someone can still write it by hand
    if (book) book.status = 'DRAFT';
    return;
  }

  writeFinishedStages(item, at);
  item.status = 'READY';
  if (!book) return;
  Object.assign(book, writeDraft(book.title).details, {
    status: 'DRAFT',
    revision: book.revision + 1,
    updatedAt: iso(at),
    updatedById: null
  });
  notifyUsers(
    {
      topic: 'BOOKS',
      title: `${book.title} is ready to check`,
      body: 'The AI wrote a draft of every part. Read it and correct it before it’s approved.',
      href: bookPath(book) + '/chapters-summary'
    },
    { to: item.userId }
  );
}

export function toImport(item: ImportRecord): BookImport {
  const { id, fileName, size, status, duplicateOf, error, createdAt } = item;
  const book = bookOf(item);
  const isWorking = status === 'PROCESSING';
  const done = status === 'READY' ? 1 : isWorking ? doneBy(item, Date.now()) : 0;
  return {
    id,
    fileName,
    size,
    status,
    stage: isWorking
      ? (IMPORT_STAGES.find((stage) => done < STAGES[stage].end) ?? 'PRACTICE')
      : null,
    progress: Math.floor(done * 100),
    queuePosition: status === 'QUEUED' ? waitingInLine().indexOf(item) + 1 : null,
    book: book ? { id: book.id, slug: book.slug, title: book.title } : null,
    duplicateOf,
    error,
    createdAt
  };
}
