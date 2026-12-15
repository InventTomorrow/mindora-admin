'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ListEmpty } from '@/components/list-empty';
import { SortableList } from '@/components/sortable-list';
import { getErrorMessage } from '@/lib/api-error';
import { categoryMutations, categoryQueries } from '../api/queries';
import type { Category } from '../api/types';
import { applyOrder, moveId, toCategoryGroups } from '../utils/category-order';
import { CategoryRow } from './category-row';

type Actions = { onEdit: (id: string) => void; onAddChild: (parentId: string) => void };

const getName = (category: Category) => category.name;

export function CategoryTree({ canManage, ...actions }: Actions & { canManage: boolean }) {
  const queryClient = useQueryClient();
  const { data: categories } = useSuspenseQuery(categoryQueries.list());
  const [announcement, setAnnouncement] = useState('');
  const groups = toCategoryGroups(categories);

  const { queryKey } = categoryQueries.list();
  const reorder = useMutation({
    ...categoryMutations.reorder(),
    // Shown at once, put back if the server refuses
    onMutate: async ({ orderedIds }) => {
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (list) => list && applyOrder(list, orderedIds));
      return { before };
    },
    onError: (error, _order, context) => {
      queryClient.setQueryData(queryKey, context?.before);
      toast.error(getErrorMessage(error, 'Couldn’t save the new order. Try again.'));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: categoryQueries.all() })
  });

  const move = (siblings: Category[], category: Category, to: number) => {
    const ids = siblings.map(({ id }) => id);
    if (to < 0 || to >= ids.length || ids[to] === category.id) return;
    reorder.mutate({ parentId: category.parentId, orderedIds: moveId(ids, category.id, to) });
    setAnnouncement(`${category.name} moved to position ${to + 1} of ${ids.length}`);
  };

  if (groups.length === 0) {
    return (
      <ListEmpty
        icon='categories'
        title='No categories yet'
        description='Add the first one so books have somewhere to go.'
      />
    );
  }

  const topLevel = groups.map((group) => group.category);
  return (
    <>
      <SortableList
        items={topLevel}
        getName={getName}
        onMove={move}
        className='divide-y rounded-lg border'
      >
        {(category, dragHandle, position) => {
          const { children } = groups[position.index];
          return (
            <>
              <CategoryRow
                category={category}
                childCount={children.length}
                canManage={canManage}
                dragHandle={dragHandle}
                position={position}
                {...actions}
              />
              {children.length > 0 && (
                <SortableList items={children} getName={getName} onMove={move} className='pb-2'>
                  {(child, childHandle, childPosition) => (
                    <CategoryRow
                      category={child}
                      childCount={0}
                      canManage={canManage}
                      dragHandle={childHandle}
                      position={childPosition}
                      {...actions}
                    />
                  )}
                </SortableList>
              )}
            </>
          );
        }}
      </SortableList>
      <p role='status' className='sr-only'>
        {announcement}
      </p>
    </>
  );
}
