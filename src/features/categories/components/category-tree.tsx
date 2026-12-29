'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ListEmpty } from '@/components/list-empty';
import { SortableList } from '@/components/sortable-list';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/api-error';
import { categoryQueries } from '../api/queries';
import { reorderCategories } from '../api/service';
import type { Category } from '../api/types';
import { applyOrder, moveId, toCategoryGroups } from '../utils/category-order';
import { CategoryRow } from './category-row';
import { TaxonomyPagination, type ChangeTaxonomyPage } from './taxonomy-pagination';

type Actions = { onEdit: (id: string) => void; onAddChild: (parentId: string) => void };

const getName = (category: Category) => category.name;

export function CategoryTree({
  canManage,
  pagination,
  ...actions
}: Actions & { canManage: boolean; pagination?: { page: number; onChange: ChangeTaxonomyPage } }) {
  const queryClient = useQueryClient();
  const [localPage, setLocalPage] = useState(1);
  const options = categoryQueries.page(Math.max(1, pagination?.page ?? localPage));
  const { data, isPending, isPlaceholderData, isError, error, refetch } = useQuery({
    ...options,
    placeholderData: keepPreviousData
  });
  const [announcement, setAnnouncement] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const groups = toCategoryGroups(data?.items ?? []);
  const rootOffset = data ? (data.page - 1) * data.pageSize : 0;

  const { queryKey } = options;
  const reorder = useMutation({
    mutationFn: async ({
      category,
      ids,
      offset,
      to,
      count
    }: {
      category: Category;
      ids: string[];
      offset: number;
      to: number;
      count: number;
    }) => {
      let allIds = ids;
      if (ids.length !== count) {
        // The order endpoint accepts every sibling. Only load the full tree for a root reorder across a paginated list.
        const all = await queryClient.query({ ...categoryQueries.list(), staleTime: 0 });
        allIds = all.filter(({ parentId }) => parentId === null).map(({ id }) => id);
        if (ids.some((id, index) => allIds[offset + index] !== id) || to >= allIds.length) {
          throw new Error('The category page changed while reordering');
        }
      }
      await reorderCategories({
        parentId: category.parentId,
        orderedIds: moveId(allIds, category.id, to)
      });
    },
    // Shown at once, put back if the server refuses
    onMutate: async ({ category, ids, offset, to }) => {
      const index = to - offset;
      if (index < 0 || index >= ids.length) return;
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData(queryKey);
      if (!before) return;
      queryClient.setQueryData(queryKey, {
        ...before,
        items: applyOrder(before.items, moveId(ids, category.id, index))
      });
      return { before, queryKey };
    },
    onSuccess: (_result, { category, to, count }) => {
      setAnnouncement(`${category.name} moved to position ${to + 1} of ${count}`);
    },
    onError: (error, _order, context) => {
      if (context) queryClient.setQueryData(context.queryKey, context.before);
      toast.error(getErrorMessage(error, 'Couldn’t save the new order. Try again.'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: categoryQueries.all() })
  });

  const move = (siblings: Category[], category: Category, to: number) => {
    if (!data || isPlaceholderData || !canManage || reorder.isPending) return;
    const isRoot = category.parentId === null;
    const offset = isRoot ? rootOffset : 0;
    const count = isRoot ? data.total : siblings.length;
    const ids = siblings.map(({ id }) => id);
    if (to < 0 || to >= count || ids[to - offset] === category.id) return;
    reorder.mutate({ category, ids, offset, to, count });
  };

  if (isError) {
    return (
      <ListEmpty
        icon='alertCircle'
        title='Couldn’t load categories'
        description={getErrorMessage(error, 'Try loading the categories again.')}
        action={
          <Button variant='outline' onClick={() => void refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (isPending) {
    return <Skeleton role='status' aria-label='Loading categories' className='h-48 w-full' />;
  }

  const topLevel = groups.map((group) => group.category);
  return (
    <div className='flex min-w-0 flex-col gap-4'>
      <TaxonomyPagination
        result={data}
        label='top-level categories'
        pending={isPlaceholderData}
        disabled={reorder.isPending}
        onPageChange={pagination?.onChange ?? setLocalPage}
      />
      {isPlaceholderData || (data.total > 0 && !topLevel.length) ? (
        <Skeleton role='status' aria-label='Loading categories' className='h-48 w-full' />
      ) : data.total === 0 ? (
        <ListEmpty
          icon='categories'
          title='No categories yet'
          description='Add the first one so books have somewhere to go.'
        />
      ) : (
        <SortableList
          items={topLevel}
          getName={getName}
          onMove={(siblings, category, index) => move(siblings, category, rootOffset + index)}
          disabled={!canManage || reorder.isPending}
          className='divide-y rounded-lg border'
        >
          {(category, dragHandle, position) => {
            const { children } = groups[position.index];
            return (
              <Collapsible
                open={!collapsed[category.id]}
                onOpenChange={(open) =>
                  setCollapsed((previous) => ({ ...previous, [category.id]: !open }))
                }
              >
                <CategoryRow
                  category={category}
                  childCount={children.length}
                  canManage={canManage}
                  dragHandle={dragHandle}
                  position={{
                    index: rootOffset + position.index,
                    count: data.total,
                    moveTo: (index) => move(topLevel, category, index)
                  }}
                  reordering={reorder.isPending}
                  {...actions}
                  onAddChild={(parentId) => {
                    setCollapsed((previous) => ({ ...previous, [parentId]: false }));
                    actions.onAddChild(parentId);
                  }}
                />
                {children.length > 0 && (
                  <CollapsibleContent className='h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none'>
                    <SortableList
                      items={children}
                      getName={getName}
                      onMove={move}
                      disabled={!canManage || reorder.isPending}
                      className='border-border ml-3 mb-2 border-l sm:ml-9'
                    >
                      {(child, childHandle, childPosition) => (
                        <CategoryRow
                          category={child}
                          childCount={0}
                          canManage={canManage}
                          dragHandle={childHandle}
                          position={childPosition}
                          reordering={reorder.isPending}
                          {...actions}
                        />
                      )}
                    </SortableList>
                  </CollapsibleContent>
                )}
              </Collapsible>
            );
          }}
        </SortableList>
      )}
      <p role='status' className='sr-only'>
        {announcement}
      </p>
    </div>
  );
}
