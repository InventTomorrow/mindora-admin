'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { Icons } from '@/components/icons';
import type { DragHandle, RowMove } from '@/components/sortable-list';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import { CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import type { Category } from '../api/types';
import { getCategoryIcon, getVisibility } from '../constants/options';
import { useCategoryStatus } from '../hooks/use-category-status';
import { RetireCategoryDialog, type RetireAction } from './retire-category-dialog';

export function CategoryRow({
  category,
  childCount,
  canManage,
  dragHandle: { setActivatorNodeRef, attributes, listeners },
  position,
  reordering,
  onEdit,
  onAddChild
}: {
  category: Category;
  childCount: number;
  canManage: boolean;
  dragHandle: DragHandle;
  position: RowMove;
  reordering: boolean;
  onEdit: (id: string) => void;
  onAddChild: (parentId: string) => void;
}) {
  const [retire, setRetire] = useState<RetireAction | null>(null);
  const status = useCategoryStatus();
  const isTopLevel = category.parentId === null;
  const Icon = Icons[getCategoryIcon(category.icon)];
  const { name, bookCount } = category;
  const isFirst = reordering || position.index === 0;
  const isLast = reordering || position.index === position.count - 1;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-1 px-3',
        isTopLevel ? 'py-3' : 'py-1.5 pl-3 sm:pl-4'
      )}
    >
      {canManage && (
        <Button
          ref={setActivatorNodeRef}
          variant='ghost'
          size='icon'
          className='text-muted-foreground cursor-grab touch-none active:cursor-grabbing'
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${name}`}
          disabled={reordering || position.count < 2}
        >
          <Icons.gripVertical />
        </Button>
      )}
      {(isTopLevel || category.icon) && <Icon aria-hidden='true' className='size-5 shrink-0' />}
      <div className='min-w-0 flex-[1_1_8rem] wrap-anywhere'>
        {canManage ? (
          <button
            type='button'
            onClick={() => onEdit(category.id)}
            className={cn(
              'focus-visible:ring-ring max-w-full rounded-sm text-left outline-none hover:underline focus-visible:ring-2',
              isTopLevel ? 'text-base font-semibold' : 'font-medium'
            )}
          >
            {name}
          </button>
        ) : (
          <p className={isTopLevel ? 'text-base font-semibold' : 'font-medium'}>{name}</p>
        )}
        {isTopLevel && category.description && (
          <p className='text-muted-foreground text-sm'>{category.description}</p>
        )}
      </div>
      <div className='flex items-center gap-3 max-sm:order-last max-sm:w-full max-sm:pl-11'>
        <StatusLabel {...getVisibility(category)} className='sm:w-28' />
        <span className='w-18 text-sm tabular-nums sm:text-right'>
          {bookCount > 0 ? (
            <Link
              href={`/dashboard/books?category=${category.id}`}
              className='focus-visible:ring-ring rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2'
            >
              {bookCount === 1 ? '1 book' : `${bookCount} books`}
              <span className='sr-only'> in {name}</span>
            </Link>
          ) : (
            <span className='text-muted-foreground'>No books</span>
          )}
        </span>
      </div>

      {childCount > 0 && (
        <CollapsibleTrigger
          render={<Button variant='ghost' size='sm' className='group text-muted-foreground' />}
          aria-label={`Subcategories of ${name}`}
        >
          <span>
            {childCount} {childCount === 1 ? 'subcategory' : 'subcategories'}
          </span>
          <Icons.chevronDown className='transition-transform group-aria-expanded:rotate-180 motion-reduce:transition-none' />
        </CollapsibleTrigger>
      )}

      {canManage && (
        <div className='flex items-center'>
          {/* aria-disabled, not disabled: at the end of the list the button must keep focus */}
          <Button
            variant='ghost'
            size='icon'
            aria-label={`Move ${name} up`}
            aria-disabled={isFirst}
            className='text-muted-foreground aria-disabled:opacity-40 max-sm:hidden'
            onClick={() => position.moveTo(position.index - 1)}
          >
            <Icons.arrowUp />
          </Button>
          <Button
            variant='ghost'
            size='icon'
            aria-label={`Move ${name} down`}
            aria-disabled={isLast}
            className='text-muted-foreground aria-disabled:opacity-40 max-sm:hidden'
            onClick={() => position.moveTo(position.index + 1)}
          >
            <Icons.arrowDown />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant='ghost' size='icon' aria-label={`Actions for ${name}`} />}
            >
              <Icons.ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-48'>
              <DropdownMenuItem onClick={() => onEdit(category.id)}>
                <Icons.edit /> Edit
              </DropdownMenuItem>
              {/* Phones have no room for the move buttons in the row */}
              <DropdownMenuItem
                className='sm:hidden'
                disabled={isFirst}
                onClick={() => position.moveTo(position.index - 1)}
              >
                <Icons.arrowUp /> Move up
              </DropdownMenuItem>
              <DropdownMenuItem
                className='sm:hidden'
                disabled={isLast}
                onClick={() => position.moveTo(position.index + 1)}
              >
                <Icons.arrowDown /> Move down
              </DropdownMenuItem>
              {isTopLevel && (
                <DropdownMenuItem onClick={() => onAddChild(category.id)}>
                  <Icons.add /> Add a subcategory
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              {category.status === 'ACTIVE' ? (
                <DropdownMenuItem onClick={() => setRetire('hide')}>
                  <Icons.eyeOff /> Hide from the app
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  onClick={() => status.mutate({ id: category.id, change: { status: 'ACTIVE' } })}
                >
                  <Icons.mobile /> Show in the app
                </DropdownMenuItem>
              )}
              {category.status !== 'ARCHIVED' && (
                <DropdownMenuItem onClick={() => setRetire('archive')}>
                  <Icons.archive /> Archive
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant='destructive' onClick={() => setRetire('delete')}>
                <Icons.trash /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {retire && (
        <Suspense
          fallback={
            <p role='status' className='sr-only'>
              Loading category options…
            </p>
          }
        >
          <RetireCategoryDialog
            category={category}
            childCount={childCount}
            action={retire}
            onClose={() => setRetire(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
