import { describe, expect, test } from 'vitest';
import type { BookImport } from '../../api/types';
import type { Upload } from '../../store/uploads';
import { getUploadRows, summariseUploads } from '../upload-rows';

const server = (change: Partial<BookImport>): BookImport => ({
  id: 'i1',
  fileName: 'Deep Work - Cal Newport.pdf',
  size: 10,
  status: 'QUEUED',
  stage: null,
  progress: 0,
  queuePosition: null,
  book: { id: 'b1', title: 'Deep Work' },
  duplicateOf: null,
  error: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  ...change
});
const local = (change: Partial<Upload>): Upload => ({
  id: 'u1',
  file: new File(['x'], 'Atomic Habits.pdf'),
  status: 'SENDING',
  sent: 0.456,
  importId: null,
  error: null,
  ...change
});

describe('upload rows', () => {
  test('a file being sent shows how much has arrived, under the name its book will get', () => {
    expect(getUploadRows([local({})], [])[0]).toMatchObject({
      title: 'Atomic Habits',
      text: 'Uploading, 45%',
      progress: 45
    });
  });

  test('a fully sent file says it is finishing', () => {
    expect(getUploadRows([local({ sent: 1 })], [])[0].text).toBe('Finishing the upload');
  });

  test('a file this tab is sending appears once', () => {
    const rows = getUploadRows(
      [local({ importId: 'i1' })],
      [server({ status: 'UPLOADING', book: null })]
    );
    expect(rows.map(({ key }) => key)).toEqual(['u1']);
  });

  test('an upload that no file here belongs to is called unfinished', () => {
    const [row] = getUploadRows([], [server({ status: 'UPLOADING', book: null })]);
    expect(row.state).toBe('UNFINISHED');
    expect(row.title).toBe('Deep Work');
  });

  test('waiting books say where they are in the queue', () => {
    const rows = getUploadRows(
      [],
      [server({ id: 'a', queuePosition: 1 }), server({ id: 'b', queuePosition: 3 })]
    );
    expect(rows.map(({ text }) => text)).toEqual(['Next in the queue', 'Number 3 in the queue']);
  });

  test('a book being worked on names the part the AI is on', () => {
    const [row] = getUploadRows(
      [],
      [server({ status: 'PROCESSING', stage: 'CARDS', progress: 60 })]
    );
    expect(row).toMatchObject({ text: 'Designing the visual summary', progress: 60 });
  });
});

describe('upload summary', () => {
  const summary = (uploads: Upload[], imports: BookImport[]) =>
    summariseUploads(getUploadRows(uploads, imports));

  test('says what is happening now, then what is finished', () => {
    expect(summary([local({})], [server({}), server({ id: 'i2', status: 'READY' })])).toEqual({
      title: 'Uploading 1 book',
      detail: '1 in progress, 1 ready',
      isBusy: true
    });
  });

  test('counts waiting and working books together once every file is sent', () => {
    expect(
      summary([], [server({}), server({ id: 'i2', status: 'PROCESSING', stage: 'READING' })]).title
    ).toBe('AI is working on 2 books');
  });

  test('leads with problems when nothing is running', () => {
    expect(
      summary([local({ status: 'FAILED', error: 'No' })], [server({ status: 'READY' })])
    ).toEqual({ title: '1 book needs attention', detail: '1 ready', isBusy: false });
  });

  test('says when every draft is ready', () => {
    expect(summary([], [server({ status: 'READY' })])).toEqual({
      title: '1 draft ready to check',
      detail: '',
      isBusy: false
    });
  });
});
