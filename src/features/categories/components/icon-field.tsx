'use client';

import { useState, useSyncExternalStore } from 'react';
import { IconInput } from '@/components/forms/icon-input';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { FieldLegend, FieldSet } from '@/components/ui/field';
import { useFieldContext } from '@/lib/form-context';
import { CATEGORY_ICONS } from '../constants/options';

const STORAGE_KEY = 'mindora:recent-category-icons';
const RECENT_COUNT = 10;
const getRecent = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
};
const getServerRecent = () => '';
const subscribe = (notify: () => void) => {
  window.addEventListener(STORAGE_KEY, notify);
  return () => window.removeEventListener(STORAGE_KEY, notify);
};

export function rememberCategoryIcon(icon: string | null) {
  if (!icon || !CATEGORY_ICONS.some(({ value }) => value === icon)) return;
  const recent = [...new Set([icon, ...getRecent().split(',')])]
    .filter(Boolean)
    .slice(0, RECENT_COUNT);
  try {
    localStorage.setItem(STORAGE_KEY, recent.join(','));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(STORAGE_KEY));
}

export function IconField({ catalogIcons }: { catalogIcons: (string | null)[] }) {
  const field = useFieldContext<string>();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const history = useSyncExternalStore(subscribe, getRecent, getServerRecent);
  const ids = [
    ...new Set([
      field.state.value,
      ...history.split(','),
      ...catalogIcons,
      ...CATEGORY_ICONS.map(({ value }) => value)
    ])
  ];
  const recent = ids
    .flatMap((id) => CATEGORY_ICONS.find(({ value }) => value === id) ?? [])
    .slice(0, RECENT_COUNT);
  const query = search.trim().toLowerCase();
  const matches = CATEGORY_ICONS.filter(({ label, value }) =>
    `${label} ${value}`.toLowerCase().includes(query)
  );

  const iconButton = (
    { value, label }: (typeof CATEGORY_ICONS)[number],
    closeAfterSelect = false
  ) => {
    const Icon = Icons[value];
    return (
      <Button
        key={value}
        type='button'
        variant={field.state.value === value ? 'secondary' : 'outline'}
        size='icon-lg'
        aria-label={label}
        aria-pressed={field.state.value === value}
        title={label}
        onClick={() => {
          field.handleChange(value);
          if (closeAfterSelect) setOpen(false);
        }}
      >
        <Icon aria-hidden='true' />
      </Button>
    );
  };

  return (
    <FieldSet>
      <FieldLegend variant='label'>Icon</FieldLegend>
      <div role='group' aria-label='Recent and suggested icons' className='flex flex-wrap gap-2'>
        {recent.map((icon) => iconButton(icon))}
      </div>
      <div className='flex flex-wrap gap-2'>
        <Button
          type='button'
          variant='outline'
          onClick={() => {
            setSearch('');
            setOpen(true);
          }}
        >
          <Icons.search data-icon='inline-start' /> Browse icons
        </Button>
        {field.state.value && (
          <Button type='button' variant='ghost' onClick={() => field.handleChange('')}>
            Clear icon
          </Button>
        )}
      </div>
      {open && (
        <Dialog open onOpenChange={setOpen}>
          <DialogContent className='max-h-[85dvh] overflow-y-auto sm:max-w-xl'>
            <DialogHeader>
              <DialogTitle>Choose a category icon</DialogTitle>
              <DialogDescription>Search by topic or icon name.</DialogDescription>
            </DialogHeader>
            <IconInput
              type='search'
              icon={Icons.search}
              aria-label='Search icons'
              placeholder='Search icons'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {matches.length > 0 ? (
              <div className='grid grid-cols-5 justify-items-center gap-2 sm:grid-cols-8'>
                {matches.map((icon) => iconButton(icon, true))}
              </div>
            ) : (
              <p className='text-muted-foreground text-sm'>No icons match.</p>
            )}
          </DialogContent>
        </Dialog>
      )}
    </FieldSet>
  );
}
