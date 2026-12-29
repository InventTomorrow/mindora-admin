import 'server-only';

import { backendFetch } from '@/lib/server/backend';
import type { ManagedOption, OptionGroup } from './api';

export const getManagedOptions = (group: OptionGroup) =>
  backendFetch<ManagedOption[]>(`/admin/options/${group}`);
