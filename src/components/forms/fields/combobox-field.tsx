'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList
} from '@/components/ui/command';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';

/** Searchable select — Popover + Command per the shadcn combobox pattern. */
export function ComboboxField({
  label,
  description,
  required,
  options,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search',
  emptyMessage = 'Nothing matches',
  clearLabel,
  allowCreate = false
}: BaseFieldProps & {
  options: { value: string; label: string; disabled?: boolean; keywords?: string[] }[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  /** Adds a first choice that empties the field, such as "No editor". */
  clearLabel?: string;
  allowCreate?: boolean;
}) {
  const field = useFieldContext<string>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const selected = options.find((o) => o.value === field.state.value);
  const listboxId = `${fieldId}-listbox`;
  const candidate = search.trim().replace(/\s+/g, ' ');
  const canCreate =
    allowCreate &&
    candidate &&
    !options.some(({ value, label, keywords = [] }) =>
      [value, label, ...keywords].some((entry) => entry.toLowerCase() === candidate.toLowerCase())
    );

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={fieldId}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setSearch('');
            field.handleBlur();
          }
        }}
      >
        <PopoverTrigger
          render={
            <Button
              id={fieldId}
              variant='outline'
              role='combobox'
              aria-controls={listboxId}
              aria-expanded={open}
              aria-invalid={isInvalid}
              aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
              className={cn(
                // Look like Input/SelectTrigger, not a filled outline button, on themes where the card colour differs from the page
                'border-input bg-transparent hover:bg-transparent aria-expanded:bg-transparent dark:border-input dark:bg-input/30 dark:hover:bg-input/50 dark:aria-expanded:bg-input/30',
                'w-full justify-between font-normal',
                !selected && 'text-muted-foreground'
              )}
            />
          }
        >
          <span className='truncate'>{selected?.label ?? placeholder}</span>
          <Icons.chevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </PopoverTrigger>
        <PopoverContent className='w-(--anchor-width) p-0'>
          <Command>
            <CommandInput
              placeholder={searchPlaceholder}
              onValueChange={allowCreate ? setSearch : undefined}
            />
            <CommandList id={listboxId}>
              <CommandEmpty>{emptyMessage}</CommandEmpty>
              <CommandGroup>
                {clearLabel && (
                  <CommandItem
                    value='clear'
                    keywords={[clearLabel]}
                    onSelect={() => {
                      field.handleChange('');
                      setSearch('');
                      setOpen(false);
                    }}
                  >
                    <Icons.check
                      className={cn('mr-2 h-4 w-4', selected ? 'opacity-0' : 'opacity-100')}
                    />
                    {clearLabel}
                  </CommandItem>
                )}
                {options.map((opt) => (
                  <CommandItem
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    keywords={[opt.label, ...(opt.keywords ?? [])]}
                    onSelect={(next) => {
                      field.handleChange(next);
                      setSearch('');
                      setOpen(false);
                    }}
                  >
                    <Icons.check
                      className={cn(
                        'mr-2 h-4 w-4',
                        field.state.value === opt.value ? 'opacity-100' : 'opacity-0'
                      )}
                    />
                    {opt.label}
                  </CommandItem>
                ))}
                {canCreate && (
                  <CommandItem
                    value={`add-${candidate}`}
                    keywords={[candidate]}
                    onSelect={() => {
                      field.handleChange(candidate);
                      setSearch('');
                      setOpen(false);
                    }}
                  >
                    <Icons.add className='mr-2 h-4 w-4' />
                    Add “{candidate}”
                  </CommandItem>
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
