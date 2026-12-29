'use client';

import { parseAsInteger, parseAsString, useQueryState, useQueryStates } from 'nuqs';
import { Suspense } from 'react';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { useCan } from '@/features/auth/components/user-provider';
import { useIsClient } from '@/hooks/use-is-client';
import { CategorySheet } from './category-sheet';
import { CategoryTree } from './category-tree';

export function TaxonomyView() {
  const isClient = useIsClient();
  const canManage = useCan('categories.manage');
  const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
  // The open category is in the address, so it can be shared and Back closes it
  const [open, setOpen] = useQueryStates(
    { category: parseAsString, parent: parseAsString },
    { history: 'push' }
  );

  return (
    <PageContainer
      pageTitle='Categories and topics'
      pageDescription='How readers browse the library. The order here is the order in the app.'
      isLoading={!isClient}
      pageHeaderAction={
        isClient &&
        canManage && (
          <Button onClick={() => void setOpen({ category: 'new', parent: null })}>
            <Icons.add /> Add a category
          </Button>
        )
      }
    >
      <CategoryTree
        canManage={canManage}
        pagination={{ page, onChange: setPage }}
        onEdit={(id) => void setOpen({ category: id, parent: null })}
        onAddChild={(parentId) => void setOpen({ category: 'new', parent: parentId })}
      />
      {canManage && open.category && (
        <Suspense
          fallback={
            <p role='status' className='sr-only'>
              Loading category editor…
            </p>
          }
        >
          <CategorySheet
            openId={open.category}
            parentId={open.parent}
            onClose={() => void setOpen({ category: null, parent: null })}
          />
        </Suspense>
      )}
    </PageContainer>
  );
}
