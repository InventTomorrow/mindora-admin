import type { ImportsResponse, StartedImport } from '@/features/imports/api/types';
import { extensionOf, FILE_TYPES, importSchema } from '@/features/imports/schemas/import';
import { getDb, newId, type ImportRecord, type AdminUserRecord } from '../db';
import { MockHttpError, notFound, parseBody, type MockRoute } from '../http';
import { enqueue, remove, retry, runImports, toImport } from '../imports';

const permission = 'books.manage' as const;

/** People see and stop only their own uploads. */
function findImport(id: string, user: AdminUserRecord) {
  const item = getDb().imports.find((entry) => entry.id === id && entry.userId === user.id);
  if (!item) throw notFound('upload');
  return item;
}

export const importRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/imports',
    permission,
    handle: ({ user }): ImportsResponse => ({
      items: getDb()
        .imports.filter((item) => item.userId === user.id)
        .map(toImport)
    })
  },
  {
    method: 'POST',
    path: '/admin/imports',
    permission,
    handle: ({ body, user }): StartedImport => {
      const { fileName, size } = parseBody(importSchema, body);
      const item: ImportRecord = {
        id: newId('import'),
        userId: user.id,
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
    handle: ({ params, user }) => {
      const item = findImport(params.id, user);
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
    handle: ({ params, user }) => {
      const item = findImport(params.id, user);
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
    handle: ({ params, user }) => {
      remove(findImport(params.id, user));
      // The next one in line can start
      runImports();
    }
  }
];
