import 'server-only';
import { backendFetch } from '@/lib/server/backend';
import type { Preferences } from '../schemas/account';
import type { Account } from './types';

export const getAccount = () => backendFetch<Account>('/admin/me');
export const getPreferences = () => backendFetch<Preferences>('/admin/me/preferences');
