import { plural } from '@/lib/plural';
import { bookPath } from '@/lib/catalog-paths';
import type { BookImport, ImportStage } from '../api/types';
import type { Upload } from '../store/uploads';
import { readFileName } from './book-name';

type UploadState =
  | 'WAITING'
  | 'SENDING'
  | 'UNFINISHED'
  | 'QUEUED'
  | 'PROCESSING'
  | 'READY'
  | 'FAILED';

/** One line of the upload panel, whether the file is still here or already on the server. */
export type UploadRow = {
  key: string;
  source: 'BROWSER' | 'SERVER';
  title: string;
  state: UploadState;
  text: string;
  /** 0 to 100. Null when there is nothing to measure. */
  progress: number | null;
  canRetry: boolean;
  bookId: string | null;
  bookPath?: string;
  duplicateTitle: string | null;
};

export const STAGE_TEXT: Record<ImportStage, string> = {
  READING: 'Reading the book',
  SUMMARY: 'Writing the summary',
  CARDS: 'Designing the visual summary',
  PRACTICE: 'Writing the flashcards and quiz'
};

function fromBrowser({ id, file, status, sent, error }: Upload): UploadRow {
  const progress = status === 'SENDING' ? Math.floor(sent * 100) : null;
  return {
    key: id,
    source: 'BROWSER',
    title: readFileName(file.name).title,
    state: status,
    text:
      error ??
      (progress === null
        ? 'Waiting to upload'
        : progress === 100
          ? 'Finishing the upload'
          : `Uploading, ${progress}%`),
    progress,
    canRetry: status === 'FAILED',
    bookId: null,
    duplicateTitle: null
  };
}

function getServerText({ status, stage, queuePosition, error }: BookImport) {
  switch (status) {
    case 'UPLOADING':
      return 'Still uploading in another window, or it was interrupted';
    case 'QUEUED':
      return queuePosition === 1 ? 'Next in the queue' : `Number ${queuePosition} in the queue`;
    case 'PROCESSING':
      return STAGE_TEXT[stage ?? 'READING'];
    case 'READY':
      return 'Draft ready to check';
    case 'FAILED':
      return error?.message ?? 'Something went wrong';
  }
}

function fromServer(item: BookImport): UploadRow {
  return {
    key: item.id,
    source: 'SERVER',
    title: item.book?.title ?? readFileName(item.fileName).title,
    state: item.status === 'UPLOADING' ? 'UNFINISHED' : item.status,
    text: getServerText(item),
    progress: item.status === 'PROCESSING' ? item.progress : null,
    canRetry: item.error?.canRetry ?? false,
    bookId: item.book?.id ?? null,
    ...(item.book && { bookPath: bookPath(item.book) }),
    duplicateTitle: item.duplicateOf?.name ?? null
  };
}

/** Oldest first, so rows keep their place while they move along. */
export function getUploadRows(uploads: Upload[], imports: BookImport[]): UploadRow[] {
  const sending = new Set(uploads.map(({ importId }) => importId));
  return [
    ...imports
      .filter(({ id }) => !sending.has(id))
      .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(fromServer),
    ...uploads.map(fromBrowser)
  ];
}

export function summariseUploads(rows: UploadRow[]) {
  const count = (...states: UploadState[]) =>
    rows.filter(({ state }) => states.includes(state)).length;
  const uploading = count('WAITING', 'SENDING');
  const working = count('QUEUED', 'PROCESSING');
  const problems = count('FAILED', 'UNFINISHED');
  const ready = count('READY');

  const parts = [
    { count: uploading, title: `Uploading ${plural(uploading, 'book')}`, detail: '' },
    {
      count: working,
      title: `AI is working on ${plural(working, 'book')}`,
      detail: `${working} in progress`
    },
    {
      count: problems,
      title: `${plural(problems, 'book')} ${problems === 1 ? 'needs' : 'need'} attention`,
      detail: `${problems} ${problems === 1 ? 'needs' : 'need'} attention`
    },
    { count: ready, title: `${plural(ready, 'draft')} ready to check`, detail: `${ready} ready` }
  ].filter((part) => part.count > 0);

  return {
    title: parts[0]?.title ?? '',
    detail: parts
      .slice(1)
      .map(({ detail }) => detail)
      .join(', '),
    isBusy: uploading + working > 0
  };
}
