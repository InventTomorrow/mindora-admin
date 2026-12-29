'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList
} from '@/components/ui/combobox';
import { Icons } from '@/components/icons';
import { InputGroupAddon } from '@/components/ui/input-group';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { useDebounce } from '@/hooks/use-debounce';
import { useFieldContext, useFieldId, useFieldInvalid } from '@/lib/form-context';
import type { InvoiceUser } from '@/features/billing/schemas/billing';
import { userQueries } from '../api/queries';

const MAX_RESULTS = 20;

/** Finds one user by name or email. The server searches, so it works with any number of them. */
export function UserPicker({ label }: { label: string }) {
  const field = useFieldContext<InvoiceUser | null>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();
  const [text, setText] = useState('');
  const search = useDebounce(text.trim(), 250);
  const { data, isError } = useQuery({
    ...userQueries.list({ page: 1, pageSize: MAX_RESULTS, search, sort: 'name.asc' }),
    placeholderData: (previous) => previous
  });
  const users: InvoiceUser[] = data?.items ?? [];

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={fieldId}>{label} *</FieldLabel>
      <Combobox
        items={users}
        // Already filtered by the server
        filter={null}
        autoHighlight
        value={field.state.value}
        itemToStringLabel={(user: InvoiceUser) => user.name}
        isItemEqualToValue={(a: InvoiceUser, b: InvoiceUser) => a.id === b.id}
        onInputValueChange={(value, details) => {
          // Choosing someone fills in their name, which isn't a search
          setText(details.reason === 'input-change' ? value : '');
        }}
        onValueChange={(user: InvoiceUser | null) => field.handleChange(user)}
        onOpenChange={(open) => !open && field.handleBlur()}
      >
        <ComboboxInput
          id={fieldId}
          showTrigger={false}
          placeholder='Search name or email'
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
        >
          <InputGroupAddon>
            <Icons.account aria-hidden />
          </InputGroupAddon>
        </ComboboxInput>
        <ComboboxContent>
          <ComboboxEmpty>
            {isError ? 'Couldn’t load users. Type again to retry.' : 'No users match'}
          </ComboboxEmpty>
          <ComboboxList>
            {(user: InvoiceUser) => (
              <ComboboxItem key={user.id} value={user}>
                <span className='min-w-0'>
                  <span className='block truncate'>{user.name}</span>
                  <span className='text-muted-foreground block truncate text-xs'>{user.email}</span>
                </span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
