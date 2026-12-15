'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { can, type Permission } from '@/lib/permissions';
import type { CurrentStaff } from '../api/types';

const StaffContext = createContext<CurrentStaff | null>(null);

export function StaffProvider({ staff, children }: { staff: CurrentStaff; children: ReactNode }) {
  return <StaffContext.Provider value={staff}>{children}</StaffContext.Provider>;
}

/** The signed-in person. */
export function useStaff() {
  const staff = useContext(StaffContext);
  if (!staff) throw new Error('useStaff must be used inside StaffProvider');
  return staff;
}

/** Decides which controls to show. The backend makes the real decision. */
export function useCan(permission: Permission) {
  return can(useStaff().role, permission);
}
