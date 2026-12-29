'use client';

import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { MultiComboboxField } from '@/components/forms/fields/multi-combobox-field';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useFieldContext } from '@/lib/form-context';
import { authorQueries } from '../api/queries';
import type { Author } from '../api/types';
import { AuthorSheet } from './author-sheet';

/**
 * Picks author profiles for a book. Someone who isn't in the list yet can be added on the spot.
 * Render inside `form.AppField` over a `string[]` of author IDs.
 */
export function AuthorsField() {
  const field = useFieldContext<string[]>();
  const queryClient = useQueryClient();
  const { data: authors } = useSuspenseQuery(authorQueries.options());
  const [newName, setNewName] = useState<string | null>(null);

  const select = ({ id, name }: Author) => {
    // In the list at once, so the new author's name shows without waiting for a refresh
    queryClient.setQueryData(authorQueries.options().queryKey, (list = []) => [
      ...list,
      { id, name }
    ]);
    field.pushValue(id);
    setNewName(null);
  };

  return (
    <>
      <MultiComboboxField
        label='Authors'
        required
        description='Choose a profile. If someone isn’t listed, type their name to add them.'
        options={authors.map(({ id, name }) => ({ value: id, label: name }))}
        placeholder='Search authors'
        create={{ label: (text) => `Add “${text}” as a new author`, onSelect: setNewName }}
      />
      <Button
        type='button'
        variant='outline'
        size='sm'
        className='self-start'
        onClick={() => setNewName('')}
      >
        <Icons.add data-icon='inline-start' /> Add an author
      </Button>
      <AuthorSheet
        open={newName !== null}
        initialName={newName ?? undefined}
        onClose={() => setNewName(null)}
        onSaved={select}
      />
    </>
  );
}
