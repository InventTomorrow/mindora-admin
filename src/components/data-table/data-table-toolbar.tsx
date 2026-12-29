'use client';

import { type Column, type ReactTable, type RowData, Subscribe } from '@tanstack/react-table';
import { cn } from '@/lib/utils';
import * as React from 'react';

import type { DataTableFeatures } from '@/lib/data-table-features';
import { getColumnFiltersKey } from '@/lib/data-table-parsers';
import type { ColumnFilterItem } from '@/lib/data-table-types';
import { createPlainFilter, getIsPlainFilter, getPlainFilterValue } from '@/lib/data-table-utils';

import { DataTableDateFilter } from '@/components/data-table/data-table-date-filter';
import { DataTableFacetedFilter } from '@/components/data-table/data-table-faceted-filter';
import {
  DataTableFilterControl,
  type FilterControl
} from '@/components/data-table/data-table-filter-control';
import { DataTableSliderFilter } from '@/components/data-table/data-table-slider-filter';
import { DataTableViewOptions } from '@/components/data-table/data-table-view-options';
import { IconInput } from '@/components/forms/icon-input';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';

interface DataTableToolbarProps<TData extends RowData> extends React.ComponentProps<'div'> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  showColumnOptions?: boolean;
}

export function DataTableToolbar<TData extends RowData>({
  table,
  showColumnOptions = true,
  children,
  className,
  ...props
}: DataTableToolbarProps<TData>) {
  const [searchColumns, filterColumns] = React.useMemo(() => {
    const columns = table.getAllColumns().filter((column) => column.getCanFilter());
    return [
      columns.filter((column) => column.columnDef.meta?.variant === 'text'),
      columns.filter(
        (column) => column.columnDef.meta?.variant && column.columnDef.meta.variant !== 'text'
      )
    ];
  }, [table]);
  function onReset() {
    table.resetColumnFilters(true);
    table.resetJoinOperator(true);
  }

  return (
    <div
      data-slot='data-table-toolbar'
      className={cn('flex w-full items-start justify-between gap-2', className)}
      {...props}
    >
      <div className='flex flex-1 flex-wrap items-center gap-2'>
        {searchColumns.map((column) => (
          <DataTableToolbarFilter key={column.id} column={column} />
        ))}
        {filterColumns.length === 1 && <DataTableToolbarFilter column={filterColumns[0]} />}
        {filterColumns.length <= 1 && searchColumns.length + filterColumns.length > 0 && (
          <Subscribe source={table.atoms.columnFilters} selector={(filters) => filters.length > 0}>
            {(isFiltered) =>
              isFiltered && (
                <Button aria-label='Reset filters' variant='ghost' onClick={onReset}>
                  <Icons.close data-icon='inline-start' />
                  Reset
                </Button>
              )
            }
          </Subscribe>
        )}
        {filterColumns.length > 1 && (
          <DataTableGroupedFilters table={table} columns={filterColumns} />
        )}
      </div>
      <div className='flex items-center gap-2'>
        {children}
        {showColumnOptions && <DataTableViewOptions table={table} align='end' />}
      </div>
    </div>
  );
}

interface DataTableGroupedFiltersProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  columns: Column<DataTableFeatures, TData>[];
}

function DataTableGroupedFilters<TData extends RowData>({
  table,
  columns
}: DataTableGroupedFiltersProps<TData>) {
  const filterIds = React.useMemo(() => new Set(columns.map((column) => column.id)), [columns]);
  const [draft, setDraft] = React.useState<ColumnFilterItem[] | null>(null);

  function updateFilter(column: Column<DataTableFeatures, TData>, value: unknown) {
    const next = createPlainFilter(column.id, column.columnDef.meta?.variant ?? 'text', value);

    setDraft((filters) => {
      if (!filters) return filters;

      const index = filters.findIndex(
        (filter) => filter.id === column.id && getIsPlainFilter(filter)
      );
      if (index === -1) return next ? [...filters, next] : filters;
      if (!next) return filters.filter((_, filterIndex) => filterIndex !== index);

      return filters.map((filter, filterIndex) =>
        filterIndex === index ? { ...next, filterId: filter.filterId } : filter
      );
    });
  }

  return (
    <Subscribe source={table.atoms.columnFilters} selector={() => table.getColumnFilterItems()}>
      {(filters) => {
        const applied = filters.filter((filter) => filterIds.has(filter.id));
        const shown = draft ?? applied;
        const hasChanges = getColumnFiltersKey(shown) !== getColumnFiltersKey(applied);

        return (
          <Popover open={draft !== null} onOpenChange={(open) => setDraft(open ? applied : null)}>
            <PopoverTrigger render={<Button variant='outline' />}>
              <Icons.adjustments data-icon='inline-start' />
              {applied.length ? `Filters (${applied.length})` : 'Filters'}
            </PopoverTrigger>
            <PopoverContent align='start'>
              <PopoverTitle>Filters</PopoverTitle>
              <div className='flex flex-wrap gap-2'>
                {columns.map((column) => {
                  const filter = shown.find(
                    (filter) => filter.id === column.id && getIsPlainFilter(filter)
                  );

                  return (
                    <DataTableToolbarFilter
                      key={column.id}
                      column={column}
                      control={{
                        value: filter && getPlainFilterValue(filter),
                        onValueChange: (value) => updateFilter(column, value)
                      }}
                    />
                  );
                })}
              </div>
              <div className='flex flex-wrap items-center justify-between gap-2 border-t pt-2.5'>
                <Button variant='ghost' disabled={!shown.length} onClick={() => setDraft([])}>
                  Reset filters
                </Button>
                <Button
                  disabled={!hasChanges}
                  onClick={() => {
                    table.setColumnFilters((current) => [
                      ...current.filter((filter) => !filterIds.has(filter.id)),
                      ...shown
                    ]);
                    setDraft(null);
                  }}
                >
                  Apply filters
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        );
      }}
    </Subscribe>
  );
}

interface DataTableToolbarFilterProps<TData extends RowData> {
  column: Column<DataTableFeatures, TData>;
  control?: FilterControl;
}

function DataTableToolbarFilter<TData extends RowData>({
  column,
  control
}: DataTableToolbarFilterProps<TData>) {
  const columnMeta = column.columnDef.meta;
  if (!columnMeta?.variant) return null;

  const title = columnMeta.label ?? column.id;
  const placeholder = columnMeta.placeholder ?? columnMeta.label;

  switch (columnMeta.variant) {
    case 'text':
      return (
        <DataTableFilterInput
          column={column}
          type='search'
          aria-label={placeholder}
          placeholder={placeholder}
          className='w-full sm:w-64'
        />
      );

    case 'number':
      return (
        <div className='relative'>
          <DataTableFilterInput
            column={column}
            control={control}
            type='number'
            inputMode='numeric'
            aria-label={placeholder}
            placeholder={placeholder}
            className={cn('w-30', columnMeta.unit && 'pe-8')}
          />
          {columnMeta.unit && (
            <span className='absolute inset-e-0 top-0 bottom-0 flex items-center rounded-e-md bg-accent px-2 text-sm text-muted-foreground'>
              {columnMeta.unit}
            </span>
          )}
        </div>
      );

    case 'range':
      return <DataTableSliderFilter column={column} title={title} control={control} />;

    case 'date':
    case 'dateRange':
      return (
        <DataTableDateFilter
          column={column}
          control={control}
          title={title}
          multiple={columnMeta.variant === 'dateRange'}
        />
      );

    case 'select':
    case 'multiSelect':
      return (
        <DataTableFacetedFilter
          column={column}
          control={control}
          title={title}
          options={columnMeta.options ?? []}
          multiple={columnMeta.variant === 'multiSelect'}
        />
      );

    default:
      return null;
  }
}

function readFilterInputValue(value: unknown) {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.join(',');
  }

  return '';
}

interface DataTableFilterInputProps<TData extends RowData> extends React.ComponentProps<'input'> {
  column: Column<DataTableFeatures, TData>;
  control?: FilterControl;
}

function DataTableFilterInput<TData extends RowData>({
  column,
  control,
  type = 'text',
  ...props
}: DataTableFilterInputProps<TData>) {
  return (
    <DataTableFilterControl column={column} control={control}>
      {({ value, onValueChange }) => {
        const inputProps: React.ComponentProps<'input'> = {
          type,
          ...props,
          value: readFilterInputValue(value),
          onChange: (event) => onValueChange(event.target.value || undefined)
        };

        return type === 'search' ? (
          <IconInput {...inputProps} icon={Icons.search} />
        ) : (
          <Input {...inputProps} />
        );
      }}
    </DataTableFilterControl>
  );
}
