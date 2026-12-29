'use client';

import { can, type Permission } from '@/lib/permissions';
import { createContext, useContext, type ReactNode } from 'react';
import type { CurrentUser } from '../api/types';

const UserContext = createContext<CurrentUser | null>(null);

export function UserProvider({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

/** The signed-in person. */
export function useUser() {
  const user = useContext(UserContext);
  if (!user) throw new Error('useUser must be used inside UserProvider');
  return user;
}

/** Decides which controls to show. The backend makes the real decision. */
export function useCan(permission: Permission) {
  return can(useUser().role, permission);
}
