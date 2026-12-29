import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getTeam, inviteMember, signOutMember, updateMember } from './service';
import type { TeamFilters } from './types';

export const teamQueries = {
  all: () => ['team'] as const,
  list: (filters: TeamFilters) =>
    queryOptions({
      queryKey: [...teamQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getTeam(filters, signal)
    })
};

export const teamMutations = {
  invite: () => mutationOptions({ mutationFn: inviteMember }),
  update: () => mutationOptions({ mutationFn: updateMember }),
  signOut: () => mutationOptions({ mutationFn: signOutMember })
};
