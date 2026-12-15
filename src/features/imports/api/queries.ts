import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { getImports, removeImport, retryImport } from './service';
import type { BookImport } from './types';

const POLL_MS = 1500;

/** Still moving, so worth asking about again. */
export const isWorking = ({ status }: BookImport) => status === 'QUEUED' || status === 'PROCESSING';

export const importQueries = {
  all: () => ['imports'] as const,
  list: () =>
    queryOptions({
      queryKey: importQueries.all(),
      queryFn: ({ signal }) => getImports(signal),
      refetchInterval: ({ state }) => (state.data?.items.some(isWorking) ? POLL_MS : false)
    })
};

export const importMutations = {
  retry: () => mutationOptions({ mutationFn: retryImport }),
  remove: () => mutationOptions({ mutationFn: removeImport })
};
