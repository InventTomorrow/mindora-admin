import type { UploadTarget } from '@/lib/send-file';
import type { NamedRef } from '@/lib/api-types';

/** What the AI does with a book, in order. Each part of the book appears when its stage is done. */
export const IMPORT_STAGES = ['READING', 'SUMMARY', 'CARDS', 'PRACTICE'] as const;
export type ImportStage = (typeof IMPORT_STAGES)[number];

export type ImportStatus = 'UPLOADING' | 'QUEUED' | 'PROCESSING' | 'READY' | 'FAILED';

/** One uploaded file on its way to becoming a book. */
export type BookImport = {
  id: string;
  fileName: string;
  size: number;
  status: ImportStatus;
  /** Set while the AI works on it. */
  stage: ImportStage | null;
  /** 0 to 100, over all stages. */
  progress: number;
  /** 1 is next. Set while it waits. */
  queuePosition: number | null;
  /** Null until the whole file has arrived. */
  book: { id: string; slug?: string; title: string } | null;
  /** A book with the same title that was already there. */
  duplicateOf: NamedRef | null;
  error: { message: string; canRetry: boolean } | null;
  createdAt: string;
};

export type ImportsResponse = { items: BookImport[] };

/** Where the browser sends the file. A signed storage address, so the file skips our server. */
export type StartedImport = {
  import: BookImport;
  upload: UploadTarget;
};
