'use client';

import { parseAsString, parseAsStringLiteral, useQueryState, useQueryStates } from 'nuqs';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCan } from '@/features/auth/components/staff-provider';
import { CategorySheet } from './category-sheet';
import { CategoryTree } from './category-tree';
import { TagList } from './tag-list';

const TABS = ['categories', 'tags'] as const;

export function TaxonomyView() {
  const canManage = useCan('categories.manage');
  const [tab, setTab] = useQueryState(
    'tab',
    parseAsStringLiteral(TABS).withDefault('categories').withOptions({ history: 'push' })
  );
  // The open category is in the address, so it can be shared and Back closes it
  const [open, setOpen] = useQueryStates(
    { category: parseAsString, parent: parseAsString },
    { history: 'push' }
  );

  return (
    <PageContainer
      pageTitle='Categories and topics'
      pageDescription={
        tab === 'categories'
          ? 'How readers browse the library. The order here is the order in the app.'
          : 'Topics that cut across categories. A book can have several.'
      }
      pageHeaderAction={
        canManage &&
        tab === 'categories' && (
          <Button onClick={() => void setOpen({ category: 'new', parent: null })}>
            <Icons.add /> Add a category
          </Button>
        )
      }
    >
      <Tabs value={tab} onValueChange={(value) => void setTab(value)} className='gap-5'>
        <TabsList>
          <TabsTrigger value='categories' className='px-3'>
            Categories
          </TabsTrigger>
          <TabsTrigger value='tags' className='px-3'>
            Tags
          </TabsTrigger>
        </TabsList>
        <TabsContent value='categories'>
          <CategoryTree
            canManage={canManage}
            onEdit={(id) => void setOpen({ category: id, parent: null })}
            onAddChild={(parentId) => void setOpen({ category: 'new', parent: parentId })}
          />
        </TabsContent>
        <TabsContent value='tags'>
          <TagList canManage={canManage} />
        </TabsContent>
      </Tabs>
      {canManage && (
        <CategorySheet
          openId={open.category}
          parentId={open.parent}
          onClose={() => void setOpen({ category: null, parent: null })}
        />
      )}
    </PageContainer>
  );
}
