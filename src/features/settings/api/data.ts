import 'server-only';
import { backendFetch } from '@/lib/server/backend';
import type { Settings } from '../schemas/settings';

export const getSettings = () => backendFetch<Settings>('/admin/settings');
