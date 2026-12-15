import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getSettings, updateSettings } from './service';

export const settingsQueries = {
  current: () => queryOptions({ queryKey: ['settings'] as const, queryFn: getSettings })
};

export const settingsMutations = {
  update: () => mutationOptions({ mutationFn: updateSettings })
};
