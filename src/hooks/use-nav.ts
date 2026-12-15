'use client';

import { useMemo } from 'react';
import { navGroups } from '@/config/nav-config';
import { useStaff } from '@/features/auth/components/staff-provider';
import { can } from '@/lib/permissions';

/** The navigation this person's role can open. */
export function useNavGroups() {
  const { role } = useStaff();
  return useMemo(
    () =>
      navGroups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => !item.permission || can(role, item.permission))
        }))
        .filter((group) => group.items.length > 0),
    [role]
  );
}
