import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContentOverview, ContentSection } from '@/features/book-content/api/types';
import type { Book } from '@/features/books/api/types';
import type { BookImport, ImportsResponse, StartedImport } from '@/features/imports/api/types';
import { getDb, resetDb } from '../db';
import { GENERATION_MS, receiveFile } from '../imports';
import { signIn } from './support';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_BOOK_UPLOADS_ENABLED', 'true');
  vi.useFakeTimers({ toFake: ['Date'] });
  resetDb();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const PDF = new TextEncoder().encode('%PDF-1.7 the rest of the book');
const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);

type Call = Awaited<ReturnType<typeof signIn>>;

async function upload(call: Call, fileName: string, bytes = PDF) {
  const { body } = await call<StartedImport>('POST', '/admin/imports', {
    fileName,
    size: bytes.length,
    hasRights: true
  });
  receiveFile(body.import.id, { size: bytes.length, head: bytes });
  return (await call<BookImport>('POST', `/admin/imports/${body.import.id}/complete`)).body;
}

const list = async (call: Call) =>
  (await call<ImportsResponse>('GET', '/admin/imports')).body.items;

describe('uploading books', () => {
  it('turns a file into a book with every part written, and none of it approved', async () => {
    const call = await signIn('SUPER_ADMIN');
    const started = await upload(call, 'deep_work - Cal Newport.pdf');
    const bookId = started.book!.id;
    expect(started).toMatchObject({ status: 'PROCESSING', stage: 'READING' });
    expect(started.book).toMatchObject({ title: 'Deep work' });

    const during = await call<Book>('GET', `/admin/books/${bookId}`);
    expect(during.body).toMatchObject({ status: 'GENERATING', intake: 'FILE' });
    expect(during.body.authors.map(({ name }) => name)).toEqual(['Cal Newport']);

    wait(GENERATION_MS);
    expect((await list(call))[0]).toMatchObject({ status: 'READY', progress: 100 });
    const { body: book } = await call<Book>('GET', `/admin/books/${bookId}`);
    expect(book.status).toBe('DRAFT');
    expect(book.description).toBeTruthy();

    const { body } = await call<ContentOverview>('GET', `/admin/books/${bookId}/content`);
    expect(body.visualSummary.cards).toBeGreaterThanOrEqual(10);
    expect(body.visualSummary.problemCards).toBe(0);
    expect(body.summary.paragraphs).toBeGreaterThan(0);
    expect(body.flashcards.shown).toBeGreaterThan(0);
    expect(body.quiz.shown).toBeGreaterThan(0);
    expect(body.about.isComplete).toBe(true);
    expect(body.approved).toEqual([]);
  });

  it('shows each part as soon as it’s written', async () => {
    const call = await signIn('SUPER_ADMIN');
    const { book } = await upload(call, 'Essentialism.pdf');
    const overview = async () =>
      (await call<ContentOverview>('GET', `/admin/books/${book!.id}/content`)).body;

    wait(GENERATION_MS * 0.1);
    expect((await overview()).summary.paragraphs).toBe(0);
    wait(GENERATION_MS * 0.4);
    expect((await overview()).summary.paragraphs).toBeGreaterThan(0);
    expect((await overview()).quiz.shown).toBe(0);
  });

  it('works on two books at a time and keeps the rest in line', async () => {
    const call = await signIn('SUPER_ADMIN');
    for (const name of ['One', 'Two', 'Three', 'Four']) await upload(call, `${name}.pdf`);
    const states = async () =>
      Object.fromEntries(
        (await list(call)).map(({ book, status, queuePosition }) => [
          book!.title,
          queuePosition === null ? status : `${status} ${queuePosition}`
        ])
      );
    expect(await states()).toEqual({
      One: 'PROCESSING',
      Two: 'PROCESSING',
      Three: 'QUEUED 1',
      Four: 'QUEUED 2'
    });
    wait(GENERATION_MS);
    expect(await states()).toEqual({
      One: 'READY',
      Two: 'READY',
      Three: 'PROCESSING',
      Four: 'PROCESSING'
    });
    // Nobody asked in between: the next ones still started when the first ones finished
    wait(GENERATION_MS);
    expect(new Set(Object.values(await states()))).toEqual(new Set(['READY']));
  });

  it('refuses a file that isn’t what its name says', async () => {
    const call = await signIn('SUPER_ADMIN');
    const before = getDb().books.length;
    const item = await upload(call, 'Fake.pdf', new TextEncoder().encode('<html>'));
    expect(item).toMatchObject({ status: 'FAILED', book: null, error: { canRetry: false } });
    expect(getDb().books).toHaveLength(before);
  });

  it('refuses other types, files that are too big, and books without the rights', async () => {
    const call = await signIn('SUPER_ADMIN');
    const start = async (input: object) =>
      (
        await call('POST', '/admin/imports', {
          fileName: 'a.pdf',
          size: 10,
          hasRights: true,
          ...input
        })
      ).status;
    expect(await start({})).toBe(201);
    expect(await start({ fileName: 'a.exe' })).toBe(422);
    expect(await start({ size: 0 })).toBe(422);
    expect(await start({ size: 101 * 1024 * 1024 })).toBe(422);
    expect(await start({ hasRights: false })).toBe(422);
  });

  it('can be tried again after the AI fails', async () => {
    const call = await signIn('SUPER_ADMIN');
    const { id } = await upload(call, 'Fails once.pdf');
    wait(GENERATION_MS);
    expect((await list(call))[0]).toMatchObject({ status: 'FAILED', error: { canRetry: true } });
    expect((await call('POST', `/admin/imports/${id}/retry`)).status).toBe(201);
    wait(GENERATION_MS);
    expect((await list(call))[0].status).toBe('READY');
  });

  it('cancelling takes the unfinished book away; clearing a finished one doesn’t', async () => {
    const call = await signIn('SUPER_ADMIN');
    const stopped = await upload(call, 'Stopped.pdf');
    await call('DELETE', `/admin/imports/${stopped.id}`);
    expect((await call('GET', `/admin/books/${stopped.book!.id}`)).status).toBe(404);

    const done = await upload(call, 'Done.pdf');
    wait(GENERATION_MS);
    await call('DELETE', `/admin/imports/${done.id}`);
    expect(await list(call)).toEqual([]);
    expect((await call('GET', `/admin/books/${done.book!.id}`)).status).toBe(200);
  });

  it('points out a book that’s already in the library', async () => {
    const call = await signIn('SUPER_ADMIN');
    const item = await upload(call, 'The Lean Startup.epub', new TextEncoder().encode('PK..'));
    expect(item.duplicateOf).toEqual({ id: 'book_1', name: 'The Lean Startup' });
  });

  it('tells the person who uploaded it, and shows it to nobody else', async () => {
    const editor = await signIn('CONTENT_EDITOR');
    const { id, book } = await upload(editor, 'Mine.pdf');
    wait(GENERATION_MS);
    await list(editor);
    const note = getDb().notifications.findLast(({ href }) => href?.includes(book!.id));
    expect(note).toMatchObject({ userId: 'user_editor', topic: 'BOOKS' });

    const admin = await signIn('SUPER_ADMIN');
    expect(await list(admin)).toEqual([]);
    expect((await admin('DELETE', `/admin/imports/${id}`)).status).toBe(404);
    const designer = await signIn('DESIGNER');
    expect((await designer('GET', '/admin/imports')).status).toBe(403);
  });
});

describe('approving what was written', () => {
  const approve = (call: Call, bookId: string, part: string, revision = 1) =>
    call<ContentSection<'about'>>('POST', `/admin/books/${bookId}/content/${part}/approve`, {
      revision
    });

  async function draft(call: Call) {
    const { book } = await upload(call, 'Range.pdf');
    wait(GENERATION_MS);
    return book!.id;
  }

  it('approves the book once every part is approved', async () => {
    const call = await signIn('SUPER_ADMIN');
    const id = await draft(call);
    const parts = ['visual-summary', 'summary', 'flashcards', 'quiz', 'about'];
    const status = async () => (await call<Book>('GET', `/admin/books/${id}`)).body.status;
    for (const part of parts) {
      expect(await status()).toBe('DRAFT');
      const { body } = await approve(call, id, part);
      expect(body).toMatchObject({ writtenBy: 'AI', approval: { by: { name: 'Sana Malik' } } });
    }
    expect(await status()).toBe('APPROVED');
  });

  it('needs approving again after a change', async () => {
    const call = await signIn('SUPER_ADMIN');
    const id = await draft(call);
    const { body } = await approve(call, id, 'about');
    const { value, revision } = body;
    const saved = await call<ContentSection<'about'>>('PUT', `/admin/books/${id}/content/about`, {
      value: { ...value, audience: 'Everyone' },
      revision
    });
    expect(saved.body).toMatchObject({ approval: null, writtenBy: 'USER' });
  });

  it('approves only what was looked at, and only when it’s finished', async () => {
    const call = await signIn('SUPER_ADMIN');
    const id = await draft(call);
    expect((await approve(call, id, 'about', 0)).code).toBe('REVISION_CONFLICT');
    expect((await approve(call, 'book_4', 'quiz', 0)).code).toBe('NOTHING_TO_APPROVE');
    // Its second card isn't finished
    expect((await approve(call, 'book_3', 'visual-summary')).code).toBe('CARDS_INCOMPLETE');
    const editor = await signIn('CONTENT_EDITOR');
    expect((await approve(editor, id, 'about')).status).toBe(403);
  });
});
