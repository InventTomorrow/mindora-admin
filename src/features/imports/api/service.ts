import { apiClient } from '@/lib/api-client';
import { ApiError } from '@/lib/api-error';
import type { ImportInput } from '../schemas/import';
import type { BookImport, ImportsResponse, StartedImport } from './types';

export const getImports = (signal?: AbortSignal) =>
  apiClient<ImportsResponse>('/admin/imports', { signal });

export const startImport = (input: ImportInput, signal?: AbortSignal) =>
  apiClient<StartedImport>('/admin/imports', {
    method: 'POST',
    body: JSON.stringify(input),
    signal
  });

export const completeImport = (id: string, signal?: AbortSignal) =>
  apiClient<BookImport>(`/admin/imports/${id}/complete`, { method: 'POST', signal });

export const retryImport = (id: string) =>
  apiClient<BookImport>(`/admin/imports/${id}/retry`, { method: 'POST' });

export const removeImport = (id: string) =>
  apiClient<void>(`/admin/imports/${id}`, { method: 'DELETE' });

/** A slow connection is fine. One that moves nothing for this long is broken. */
const STALL_MS = 60_000;

const uploadError = (message: string) =>
  new ApiError({ code: 'UPLOAD_FAILED', statusCode: 0, message });

/** Sends the file itself. XMLHttpRequest, because fetch can't say how much has been sent. */
export function sendFile(
  { url, headers }: StartedImport['upload'],
  file: File,
  { signal, onProgress }: { signal: AbortSignal; onProgress: (share: number) => void }
) {
  return new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    let isStalled = false;
    let timer: ReturnType<typeof setTimeout>;
    const waitForMore = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        isStalled = true;
        request.abort();
      }, STALL_MS);
    };
    const abort = () => request.abort();

    request.upload.onprogress = ({ loaded, total }) => {
      waitForMore();
      onProgress(total ? loaded / total : 0);
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(uploadError('The file wasn’t accepted. Try again.'));
    request.onerror = () =>
      reject(uploadError('The connection dropped. Check your internet and try again.'));
    request.onabort = () =>
      reject(
        isStalled
          ? uploadError('The upload stopped moving. Try again.')
          : new DOMException('Cancelled', 'AbortError')
      );
    request.onloadend = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    };

    signal.throwIfAborted();
    signal.addEventListener('abort', abort);
    request.open('PUT', url);
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    waitForMore();
    request.send(file);
  });
}
