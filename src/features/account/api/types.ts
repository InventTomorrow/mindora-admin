import type { CurrentStaff } from '@/features/auth/api/types';

export type Account = CurrentStaff & {
  /** Sessions on other browsers and devices. */
  otherSessions: number;
};
