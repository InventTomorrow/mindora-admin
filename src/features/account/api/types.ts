import type { CurrentUser } from '@/features/auth/api/types';

export type Account = CurrentUser & {
  /** Sessions on other browsers and devices. */
  otherSessions: number;
};
