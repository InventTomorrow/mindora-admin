'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { CategorySheet } from './category-sheet';
import { CategoryTree } from './category-tree';
import { TagList } from './tag-list';

export function TaxonomySheet({ kind }: { kind: 'categories' | 'tags' }) {
  return (
    <Sheet>
      <SheetTrigger
        render={<Button type='button' variant='outline' size='sm' className='self-start' />}
      >
        <Icons.add data-icon='inline-start' /> Manage {kind}
      </SheetTrigger>
      <SheetContent className='gap-0 data-[side=right]:w-full sm:data-[side=right]:max-w-2xl'>
        <SheetHeader className='shrink-0 border-b pr-12'>
          <SheetTitle>Manage {kind}</SheetTitle>
          <SheetDescription>
            {kind === 'categories'
              ? 'Organize the categories readers browse in the library.'
              : 'Manage the tags used across books in the library.'}
          </SheetDescription>
        </SheetHeader>
        <div className='min-h-0 flex-1 overflow-y-auto p-4'>
          {kind === 'categories' ? <CategoryManager /> : <TagList canManage />}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function CategoryManager() {
  const [editor, setEditor] = useState<{ id: string; parentId: string | null } | null>(null);

  return (
    <div className='space-y-4'>
      <div className='flex justify-end'>
        <Button onClick={() => setEditor({ id: 'new', parentId: null })}>
          <Icons.add data-icon='inline-start' /> Add a category
        </Button>
      </div>
      <CategoryTree
        canManage
        onEdit={(id) => setEditor({ id, parentId: null })}
        onAddChild={(parentId) => setEditor({ id: 'new', parentId })}
      />
      <CategorySheet
        openId={editor?.id ?? null}
        parentId={editor?.parentId ?? null}
        onClose={() => setEditor(null)}
      />
    </div>
  );
}
