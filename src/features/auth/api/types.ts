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
  recoveryCodes?: string[];
};

export type StaffSignIn =
  | CurrentUser
  | { mfa: 'code' }
  | { mfa: 'enroll'; secret: string; enrollment: string; recovering?: boolean }
  | { recoveryCodes: string[] };

export type InvitePreview = { email: string; role: UserRole; existingReader?: boolean };
