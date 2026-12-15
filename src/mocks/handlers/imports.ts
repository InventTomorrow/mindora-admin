import type { ImportsResponse, StartedImport } from '@/features/imports/api/types';
import { extensionOf, FILE_TYPES, importSchema } from '@/features/imports/schemas/import';
import { getDb, newId, type ImportRecord, type StaffRecord } from '../db';
import { MockHttpError, notFound, parseBody, type MockRoute } from '../http';
import { enqueue, remove, retry, runImports, toImport } from '../imports';

const permission = 'books.manage' as const;

/** People see and stop only their own uploads. */
function findImport(id: string, staff: StaffRecord) {
  const item = getDb().imports.find((entry) => entry.id === id && entry.staffId === staff.id);
  if (!item) throw notFound('upload');
  return item;
}

export const importRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/imports',
    permission,
    handle: ({ staff }): ImportsResponse => ({
      items: getDb()
        .imports.filter((item) => item.staffId === staff.id)
        .map(toImport)
    })
  },
  {
    method: 'POST',
    path: '/admin/imports',
    permission,
    handle: ({ body, staff }): StartedImport => {
      const { fileName, size } = parseBody(importSchema, body);
      const item: ImportRecord = {
        id: newId('import'),
        staffId: staff.id,
        fileName,
        size,
        status: 'UPLOADING',
        received: null,
        bookId: null,
        duplicateOf: null,
        queuedAt: 0,
        startedAt: 0,
        attempts: 0,
        error: null,
        createdAt: new Date().toISOString()
      };
      getDb().imports.push(item);
      return {
        import: toImport(item),
        upload: {
          url: `/api/mock-uploads/${item.id}`,
          headers: { 'Content-Type': FILE_TYPES[extensionOf(fileName)].mediaType }
        }
      };
    }
  },
  {
    method: 'POST',
    path: '/admin/imports/:id/complete',
    permission,
    handle: ({ params, staff }) => {
      const item = findImport(params.id, staff);
      // Sent again after a lost answer, it must not make a second book
      if (item.status === 'UPLOADING') {
        enqueue(item);
        runImports();
      }
      return toImport(item);
    }
  },
  {
    method: 'POST',
    path: '/admin/imports/:id/retry',
    permission,
    handle: ({ params, staff }) => {
      const item = findImport(params.id, staff);
      if (item.status !== 'FAILED' || !item.error?.canRetry) {
        throw new MockHttpError(409, 'NOT_RETRYABLE', 'This book can’t be tried again');
      }
      retry(item);
      runImports();
      return toImport(item);
    }
  },
  {
    method: 'DELETE',
    path: '/admin/imports/:id',
    permission,
    handle: ({ params, staff }) => {
      remove(findImport(params.id, staff));
      // The next one in line can start
      runImports();
    }
  }
];
