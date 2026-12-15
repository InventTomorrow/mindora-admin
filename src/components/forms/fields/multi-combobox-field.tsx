'use client';

import { Combobox as ComboboxPrimitive } from '@base-ui/react';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor
} from '@/components/ui/combobox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';

type Option = { value: string; label: string };

const CREATE = 'create-new';

/**
 * Searchable multi-select over a `string[]` of IDs. With `create`, text that matches no option is
 * offered as a new one, in the list so the arrow keys reach it.
 */
export function MultiComboboxField({
  label,
  description,
  required,
  options,
  placeholder,
  emptyMessage = 'Nothing matches',
  create
}: BaseFieldProps & {
  options: Option[];
  placeholder?: string;
  emptyMessage?: string;
  create?: { label: (text: string) => string; onSelect: (text: string) => void };
}) {
  const field = useFieldContext<string[]>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();
  const anchor = useComboboxAnchor();
  const [query, setQuery] = useState('');
  const text = query.trim();
  const isNew =
    create && text && !options.some(({ label: l }) => l.toLowerCase() === text.toLowerCase());
  const items = isNew ? [...options, { value: CREATE, label: text }] : options;
  // In the order they were chosen: the first author is the main one
  const selected = field.state.value.flatMap(
    (id) => options.find((option) => option.value === id) ?? []
  );

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={fieldId}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <Combobox
        multiple
        items={items}
        // A long list is found by typing, not by scrolling
        limit={50}
        // Enter after typing chooses the first match instead of submitting the form
        autoHighlight
        value={selected}
        onInputValueChange={setQuery}
        onValueChange={(next: Option[]) => {
          const ids = next.map((option) => option.value);
          if (ids.includes(CREATE)) create?.onSelect(text);
          else field.handleChange(ids);
        }}
        isItemEqualToValue={(a: Option, b: Option) => a.value === b.value}
        onOpenChange={(open) => !open && field.handleBlur()}
      >
        <ComboboxChips ref={anchor}>
          <ComboboxValue>
            {(chosen: Option[]) => (
              <>
                {chosen.map((option) => (
                  // The chip's own remove button has no name for screen readers
                  <ComboboxChip key={option.value} aria-label={option.label} showRemove={false}>
                    {option.label}
                    <ComboboxPrimitive.ChipRemove
                      aria-label={`Remove ${option.label}`}
                      className='text-muted-foreground hover:text-foreground focus-visible:ring-ring -mr-1 flex size-5 items-center justify-center rounded-sm outline-none focus-visible:ring-2'
                    >
                      <Icons.close aria-hidden='true' className='size-3.5' />
                    </ComboboxPrimitive.ChipRemove>
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput
                  id={fieldId}
                  placeholder={chosen.length ? undefined : placeholder}
                  aria-invalid={isInvalid}
                  aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          <ComboboxList>
            {(option: Option) => (
              <ComboboxItem key={option.value} value={option}>
                {option.value === CREATE ? create?.label(option.label) : option.label}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
