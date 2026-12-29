'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import { ComboboxField } from '@/components/forms/fields/combobox-field';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { ManageOptionsSheet } from '@/features/managed-options/manage-options-sheet';
import { managedOptionQueries } from '@/features/managed-options/api';
import { useFieldContext } from '@/lib/form-context';

export function BookOptionField({ group }: { group: 'languages' | 'audiences' }) {
  const field = useFieldContext<string>();
  const { data } = useSuspenseQuery(managedOptionQueries.list(group));
  const language = group === 'languages';
  const noun = language ? 'language' : 'audience';
  const value = field.state.value;
  const options = data
    .filter((option) => option.visible || option.key === value)
    .map((option) => ({
      value: option.key,
      label: option.visible ? option.name : `${option.name} (hidden)`
    }));
  if (value && !options.some((option) => option.value === value))
    options.push({ value, label: value });

  return (
    <div className='flex min-w-0 flex-col gap-2'>
      <ComboboxField
        label={language ? 'Language' : 'Who it’s for'}
        description={
          language ? undefined : 'Choose the main group that will benefit from this book.'
        }
        options={options}
        placeholder={`Choose a ${noun}`}
        searchPlaceholder={`Search ${group}`}
        required={language}
        clearLabel={language ? undefined : 'No audience specified'}
      />
      <ManageOptionsSheet
        group={group}
        onAdded={(option) => field.handleChange(option.key)}
        trigger={
          <Button type='button' variant='outline' size='sm' className='self-start'>
            <Icons.add data-icon='inline-start' /> Manage {group}
          </Button>
        }
      />
    </div>
  );
}
