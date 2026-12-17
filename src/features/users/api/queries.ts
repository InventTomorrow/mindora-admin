import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  deleteUser,
  getUser,
  getUsers,
  revokeUserSessions,
  sendPasswordLink,
  sendVerification,
  setSuspension,
  verifyEmail
} from './service';
import type { UserFilters } from './types';

export const userQueries = {
  all: () => ['users'] as const,
  list: (filters: UserFilters) =>
    queryOptions({
      queryKey: [...userQueries.all(), 'list', filters] as const,
      queryFn: ({ signal }) => getUsers(filters, signal)
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...userQueries.all(), 'detail', id] as const,
      queryFn: () => getUser(id)
    })
};

export const userMutations = {
  setSuspension: () => mutationOptions({ mutationFn: setSuspension }),
  verifyEmail: () => mutationOptions({ mutationFn: verifyEmail }),
  sendVerification: () => mutationOptions({ mutationFn: sendVerification }),
  sendPasswordLink: () => mutationOptions({ mutationFn: sendPasswordLink }),
  revokeSessions: () => mutationOptions({ mutationFn: revokeUserSessions }),
  remove: () => mutationOptions({ mutationFn: deleteUser })
};
