'use client';

import { parseAsInteger, useQueryStates } from 'nuqs';
import { useMemo } from 'react';
import {
  getColumnFilterParser,
  getSortingStateParser,
  serializeColumnFilter
} from '@/lib/data-table-parsers';
import type { ColumnFilterItem, ColumnSortItem, FilterVariant } from '@/lib/data-table-types';
import { DEFAULT_PAGE_SIZE, toSortParam } from '@/lib/searchparams';

/**
 * Reads a list's filters from the address, in the shape the API takes. `facets` are the
 * multi-select filter columns. nuqs shares parsed values between hooks, so the parsers here have
 * to be the ones useDataTable uses.
 */
export function useListFilters<const TFacet extends string>(
  facets: readonly TFacet[],
  variants?: Partial<Record<TFacet, FilterVariant>>
) {
  // One entry per column of a module-level constant: the keys never change between renders
  const parsers = useMemo(
    () => ({
      page: parseAsInteger.withDefault(1),
      perPage: parseAsInteger.withDefault(DEFAULT_PAGE_SIZE),
      sort: getSortingStateParser().withDefault([]),
      name: getColumnFilterParser('name', 'text'),
      ...(Object.fromEntries(
        facets.map((id) => [id, getColumnFilterParser(id, variants?.[id] ?? 'multiSelect')])
      ) as Record<TFacet, ReturnType<typeof getColumnFilterParser<TFacet>>>)
    }),
    [facets, variants]
  );
  const [state] = useQueryStates(parsers);

  // The same object until something changes, so it can be deferred
  return useMemo(() => {
    const values: Record<string, unknown> = state;
    const read = (id: string) => {
      const filter = (values[id] as ColumnFilterItem[] | null)?.[0];
      return filter && serializeColumnFilter(filter);
    };
    return {
      page: values.page as number,
      pageSize: values.perPage as number,
      search: read('name'),
      sort: toSortParam(values.sort as ColumnSortItem[]),
      ...(Object.fromEntries(facets.map((id) => [id, read(id)])) as Record<
        TFacet,
        string | undefined
      >)
    };
  }, [state, facets]);
}
