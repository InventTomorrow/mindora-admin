import { mutationOptions, queryOptions } from '@tanstack/react-query';
import {
  changePassword,
  endOtherSessions,
  getAccount,
  getPreferences,
  updatePreferences,
  updateProfile
} from './service';

export const accountQueries = {
  profile: () => queryOptions({ queryKey: ['account', 'profile'] as const, queryFn: getAccount }),
  preferences: () =>
    queryOptions({ queryKey: ['account', 'preferences'] as const, queryFn: getPreferences })
};

export const accountMutations = {
  updateProfile: () => mutationOptions({ mutationFn: updateProfile }),
  changePassword: () => mutationOptions({ mutationFn: changePassword }),
  endOtherSessions: () => mutationOptions({ mutationFn: endOtherSessions }),
  updatePreferences: () => mutationOptions({ mutationFn: updatePreferences })
};
