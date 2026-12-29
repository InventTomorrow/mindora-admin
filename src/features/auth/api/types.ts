import type { UserRole } from '@/lib/permissions';

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};

/** Returned by sign-in and invite acceptance. The token never reaches the browser. */
export type SessionResponse = {
  token: string;
  expiresAt: string;
  user: CurrentUser;
};

export type InvitePreview = { email: string; role: UserRole; existingReader?: boolean };
