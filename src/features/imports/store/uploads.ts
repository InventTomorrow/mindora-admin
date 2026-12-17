'use client';

import { create } from 'zustand';
import { getErrorMessage } from '@/lib/api-error';
import { getQueryClient } from '@/lib/query-client';
import { bookQueries } from '@/features/books/api/queries';
import { authorQueries } from '@/features/authors/api/queries';
import { importQueries } from '../api/queries';
import { sendFile } from '@/lib/send-file';
import { completeImport, removeImport, startImport } from '../api/service';

/** A file this tab is sending. Once it has arrived, the server's list takes over. */
export type Upload = {
  id: string;
  file: File;
  status: 'WAITING' | 'SENDING' | 'FAILED';
  /** 0 to 1 */
  sent: number;
  importId: string | null;
  error: string | null;
};

/** At the same time. More would only share the same connection. */
const MAX_SENDING = 3;

type UploadsState = {
  uploads: Upload[];
  /** The window where files are chosen. */
  isChoosing: boolean;
  /** The panel shows its rows, not only its title. */
  isExpanded: boolean;
};

export const useUploads = create<UploadsState>(() => ({
  uploads: [],
  isChoosing: false,
  isExpanded: true
}));

// Outside React, so uploads carry on while people move between pages
const running = new Map<string, AbortController>();

const update = (id: string, change: Partial<Upload>) =>
  useUploads.setState(({ uploads }) => ({
    uploads: uploads.map((upload) => (upload.id === id ? { ...upload, ...change } : upload))
  }));

const drop = (id: string) =>
  useUploads.setState(({ uploads }) => ({ uploads: uploads.filter((upload) => upload.id !== id) }));

const refresh = () => getQueryClient().invalidateQueries({ queryKey: importQueries.all() });

/** Starts as many waiting files as there is room for. */
function next() {
  const waiting = useUploads.getState().uploads.filter(({ status }) => status === 'WAITING');
  for (const upload of waiting.slice(0, MAX_SENDING - running.size)) void send(upload);
}

async function send({ id, file }: Upload) {
  const controller = new AbortController();
  const { signal } = controller;
  running.set(id, controller);
  update(id, { status: 'SENDING', sent: 0, error: null });
  let importId: string | null = null;
  try {
    const started = await startImport(
      { fileName: file.name, size: file.size, hasRights: true },
      signal
    );
    importId = started.import.id;
    update(id, { importId });
    await sendFile(started.upload, file, { signal, onProgress: (sent) => update(id, { sent }) });
    await completeImport(importId, signal);
    // First the server's row, then this one goes, so it never blinks out in between
    void getQueryClient().invalidateQueries({ queryKey: bookQueries.all() });
    void getQueryClient().invalidateQueries({ queryKey: authorQueries.all() });
    await refresh();
    drop(id);
  } catch (error) {
    // Nobody can finish this one any more: trying again starts another
    if (importId) removeImport(importId).catch(() => undefined);
    if (signal.aborted) drop(id);
    else {
      const message = getErrorMessage(error, 'The upload didn’t work. Try again.');
      update(id, { status: 'FAILED', importId: null, error: message });
    }
  } finally {
    running.delete(id);
    next();
  }
}

export function addUploads(files: File[]) {
  const uploads = files.map((file): Upload => ({
    id: crypto.randomUUID(),
    file,
    status: 'WAITING',
    sent: 0,
    importId: null,
    error: null
  }));
  useUploads.setState((state) => ({
    uploads: [...state.uploads, ...uploads],
    isExpanded: true
  }));
  next();
}

export function retryUpload(id: string) {
  update(id, { status: 'WAITING', error: null });
  next();
}

export function cancelUpload(id: string) {
  const controller = running.get(id);
  if (controller) controller.abort();
  else drop(id);
}
