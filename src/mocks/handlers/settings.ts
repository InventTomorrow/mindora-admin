import { settingsSchema } from '@/features/settings/schemas/settings';
import { getDb } from '../db';
import { parseBody, type MockRoute } from '../http';

const permission = 'settings.manage' as const;

export const settingsRoutes: MockRoute[] = [
  {
    method: 'GET',
    path: '/admin/settings',
    permission,
    handle: () => getDb().settings
  },
  {
    method: 'PUT',
    path: '/admin/settings',
    permission,
    handle: ({ body }) => (getDb().settings = parseBody(settingsSchema, body))
  }
];
