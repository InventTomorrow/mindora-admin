import type { StaffRole } from '@/lib/permissions';

export type CurrentStaff = { id: string; name: string; email: string; role: StaffRole };

/** Returned by sign-in and invite acceptance. The token never reaches the browser. */
export type SessionResponse = { token: string; expiresAt: string; staff: CurrentStaff };

export type InvitePreview = { email: string; role: StaffRole };
