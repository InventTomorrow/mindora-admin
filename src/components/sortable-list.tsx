'use client';

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core';
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type DragHandle = Pick<
  ReturnType<typeof useSortable>,
  'attributes' | 'listeners' | 'setActivatorNodeRef'
>;

/** Where a row is, and how its Move up and Move down buttons move it. */
export type RowMove = { index: number; count: number; moveTo: (index: number) => void };

/** A list people reorder by dragging, with the keyboard, or with buttons in the rows. */
export function SortableList<T extends { id: string }>({
  items,
  getName,
  onMove,
  disabled = false,
  className,
  children
}: {
  items: T[];
  /** What screen readers call the item while it moves. */
  getName: (item: T) => string;
  onMove: (siblings: T[], item: T, to: number) => void;
  disabled?: boolean;
  className?: string;
  children: (item: T, handle: DragHandle, position: RowMove) => ReactNode;
}) {
  // A stable ID keeps the server and browser markup the same
  const id = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const nameOf = (itemId: string | number) => {
    const item = items.find(({ id: candidate }) => candidate === itemId);
    return item ? getName(item) : '';
  };
  const placeOf = (itemId: string | number) => items.findIndex((item) => item.id === itemId) + 1;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const item = items.find((candidate) => candidate.id === active.id);
    if (!disabled && over && item) onMove(items, item, placeOf(over.id) - 1);
  };

  return (
    <DndContext
      id={id}
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements: {
          onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
          onDragOver: ({ active, over }) =>
            over
              ? `${nameOf(active.id)} is over position ${placeOf(over.id)} of ${items.length}.`
              : undefined,
          onDragEnd: ({ active, over }) =>
            over ? `${nameOf(active.id)} dropped at position ${placeOf(over.id)}.` : undefined,
          onDragCancel: ({ active }) => `${nameOf(active.id)} went back to where it was.`
        }
      }}
    >
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((item, index) => (
            <SortableItem key={item.id} id={item.id} disabled={disabled}>
              {(handle) =>
                children(item, handle, {
                  index,
                  count: items.length,
                  moveTo: (to) => onMove(items, item, to)
                })
              }
            </SortableItem>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({
  id,
  disabled,
  children
}: {
  id: string;
  disabled: boolean;
  children: (handle: DragHandle) => ReactNode;
}) {
  const { setNodeRef, transform, transition, isDragging, ...handle } = useSortable({
    id,
    disabled
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'motion-reduce:transition-none!',
        isDragging && 'bg-background ring-brand relative z-10 rounded-lg shadow-sm ring-2'
      )}
    >
      {children(handle)}
    </li>
  );
}
