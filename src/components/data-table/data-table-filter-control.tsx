'use client';

import { type Column, type RowData, Subscribe } from '@tanstack/react-table';
import type { ReactNode } from 'react';
import type { DataTableFeatures } from '@/lib/data-table-features';

export interface FilterControl {
  value: unknown;
  onValueChange: (value: unknown) => void;
}

interface DataTableFilterControlProps<TData extends RowData, TValue> {
  column?: Column<DataTableFeatures, TData, TValue>;
  control?: FilterControl;
  children: (control: FilterControl) => ReactNode;
}

export function DataTableFilterControl<TData extends RowData, TValue>({
  column,
  control,
  children
}: DataTableFilterControlProps<TData, TValue>) {
  if (control) return children(control);
  if (!column) return children({ value: undefined, onValueChange: () => {} });

  return (
    <Subscribe source={column.table.atoms.columnFilters} selector={() => column.getFilterValue()}>
      {(value) => children({ value, onValueChange: (next) => column.setFilterValue(next) })}
    </Subscribe>
  );
}
