'use client';

import { useDeferredValue, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { IconInput } from '@/components/forms/icon-input';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { SortableList, type DragHandle, type RowMove } from '@/components/sortable-list';
import { StatusLabel } from '@/components/status-label';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { getErrorMessage } from '@/lib/api-error';

type ContentItem = { id: string; isActive?: boolean };

type Props<T extends ContentItem> = {
  items: T[];
  /** One of them, lower case: "flashcard". */
  noun: string;
  /** A short text that tells the item apart. */
  getName: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  canEdit: boolean;
  isSaving: boolean;
  onEdit: (item: T) => void;
  onChange: (items: T[]) => Promise<void>;
};

/** Long enough that scrolling stops being the quickest way to find one. */
const SEARCH_FROM = 8;

/** Every word in an item, for searching. */
const textOf = (value: unknown): string => {
  if (typeof value === 'string') return value;
  return typeof value === 'object' && value !== null
    ? Object.values(value).map(textOf).join(' ')
    : '';
};

const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);

/** A list people write themselves: in their own order, each entry edited, hidden or deleted. */
export function ContentList<T extends ContentItem>(props: Props<T>) {
  const { items, noun, getName, canEdit, isSaving, onChange } = props;
  const [search, setSearch] = useState('');
  const needle = useDeferredValue(search.trim().toLowerCase());
  const [announcement, setAnnouncement] = useState('');

  const change = async (next: T[], done: string) => {
    if (isSaving) return false;
    try {
      await onChange(next);
      toast.info(`${done}. Save changes to keep it.`);
      return true;
    } catch (error) {
      toast.error(getErrorMessage(error, 'Couldn’t save that change. Try again.'));
      return false;
    }
  };

  const move = (siblings: T[], item: T, to: number) => {
    const from = siblings.indexOf(item);
    if (isSaving || to < 0 || to >= siblings.length || to === from) return;
    setAnnouncement(`${getName(item)} moved to position ${to + 1} of ${siblings.length}`);
    onChange(siblings.toSpliced(from, 1).toSpliced(to, 0, item)).catch((error: unknown) =>
      toast.error(getErrorMessage(error, 'Couldn’t save the new order. Try again.'))
    );
  };

  const rowProps = { ...props, change };
  const matches = needle
    ? items.filter((item) =>
        textOf({ ...item, id: null })
          .toLowerCase()
          .includes(needle)
      )
    : items;

  return (
    <div className='flex max-w-3xl flex-col gap-3'>
      {items.length >= SEARCH_FROM && (
        <IconInput
          type='search'
          icon={Icons.search}
          aria-label={`Search ${noun}s`}
          placeholder={`Search ${noun}s`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className='max-w-sm'
        />
      )}
      {matches.length === 0 ? (
        <ListEmpty
          icon='search'
          title={`No ${noun}s match`}
          description='Try another word, or clear the search.'
        />
      ) : needle || !canEdit ? (
        // An order among matches would say nothing about the whole list
        <ol className='divide-y rounded-lg border'>
          {matches.map((item) => (
            <li key={item.id}>
              <ContentRow item={item} number={items.indexOf(item) + 1} {...rowProps} />
            </li>
          ))}
        </ol>
      ) : (
        <SortableList
          items={items}
          getName={getName}
          onMove={move}
          className='divide-y rounded-lg border'
        >
          {(item, handle, position) => (
            <ContentRow
              item={item}
              number={position.index + 1}
              handle={handle}
              position={position}
              {...rowProps}
            />
          )}
        </SortableList>
      )}
      <p role='status' className='sr-only'>
        {announcement}
      </p>
    </div>
  );
}

function ContentRow<T extends ContentItem>({
  item,
  items,
  number,
  noun,
  handle,
  position,
  canEdit,
  isSaving,
  getName,
  renderItem,
  onEdit,
  change
}: Props<T> & {
  item: T;
  number: number;
  handle?: DragHandle;
  position?: RowMove;
  change: (items: T[], done: string) => Promise<boolean>;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const name = getName(item);
  const isHidden = item.isActive === false;
  const isFirst = position?.index === 0;
  const isLast = position && position.index === position.count - 1;

  const { setActivatorNodeRef, attributes, listeners } = handle ?? {};

  return (
    <div className='flex items-start gap-2 p-3 sm:gap-3'>
      {handle && (
        <Button
          ref={setActivatorNodeRef}
          variant='ghost'
          size='icon'
          className='text-muted-foreground -ml-1 cursor-grab touch-none active:cursor-grabbing'
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${name}`}
        >
          <Icons.gripVertical />
        </Button>
      )}
      <span className='text-muted-foreground w-5 shrink-0 pt-1.5 text-right text-sm tabular-nums'>
        {number}
      </span>
      <div className='flex min-w-0 flex-1 flex-col gap-1 pt-1'>
        {renderItem(item)}
        {isHidden && <StatusLabel label='Hidden from readers' icon='eyeOff' tone='warning' />}
      </div>
      {canEdit && (
        <div className='flex shrink-0 items-center'>
          {position && (
            <>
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
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant='ghost' size='icon' aria-label={`Actions for ${name}`} />}
            >
              <Icons.ellipsis />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-48'>
              <DropdownMenuItem onClick={() => onEdit(item)}>
                <Icons.edit /> Edit
              </DropdownMenuItem>
              {position && (
                <>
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
                </>
              )}
              {item.isActive !== undefined && (
                <DropdownMenuItem
                  onClick={() =>
                    void change(
                      items.map((other) =>
                        other.id === item.id ? { ...item, isActive: isHidden } : other
                      ),
                      isHidden
                        ? `${capitalize(noun)} shown to readers`
                        : `${capitalize(noun)} hidden`
                    )
                  }
                >
                  {isHidden ? <Icons.eye /> : <Icons.eyeOff />}
                  {isHidden ? 'Show to readers' : 'Hide from readers'}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant='destructive' onClick={() => setIsDeleting(true)}>
                <Icons.trash /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ConfirmDialog
            open={isDeleting}
            onOpenChange={setIsDeleting}
            title={`Delete this ${noun}?`}
            description={`“${name}” will be removed when you save this tab.`}
            confirmLabel={`Delete ${noun}`}
            destructive
            loading={isSaving}
            onConfirm={async () => {
              const isDone = await change(
                items.filter((other) => other.id !== item.id),
                `${capitalize(noun)} deleted`
              );
              if (isDone) setIsDeleting(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
