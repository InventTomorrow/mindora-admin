import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export const OPTION_GROUPS = {
  'plan-features': {
    kind: 'PLAN_FEATURE',
    title: 'Plan features',
    noun: 'feature',
    description:
      'Hiding a feature removes it from every plan’s customer-facing list and comparison.'
  },
  languages: {
    kind: 'LANGUAGE',
    title: 'Languages',
    noun: 'language',
    description: 'Hidden languages stay on books that already use them.'
  },
  audiences: {
    kind: 'AUDIENCE',
    title: 'Reader audiences',
    noun: 'audience',
    description: 'Hidden audiences stay on books that already use them.'
  }
} as const;

export type OptionGroup = keyof typeof OPTION_GROUPS;
export type ManagedOption = {
  id: string;
  kind: (typeof OPTION_GROUPS)[OptionGroup]['kind'];
  key: string;
  name: string;
  visible: boolean;
};

const path = (group: OptionGroup) => `/admin/options/${group}`;

export const managedOptionQueries = {
  list: (group: OptionGroup) =>
    queryOptions({
      queryKey: ['managed-options', group] as const,
      queryFn: () => apiClient<ManagedOption[]>(path(group))
    })
};

export function createOption(group: OptionGroup, input: { name: string; code?: string }) {
  return apiClient<ManagedOption>(path(group), { method: 'POST', body: JSON.stringify(input) });
}

export function updateOption(
  group: OptionGroup,
  id: string,
  input: { name?: string; visible?: boolean }
) {
  return apiClient<ManagedOption>(`${path(group)}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input)
  });
}

export function deleteOption(group: OptionGroup, id: string) {
  return apiClient<void>(`${path(group)}/${id}`, { method: 'DELETE' });
}
