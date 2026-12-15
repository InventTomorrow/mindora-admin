'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { bookQueries } from '@/features/books/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { plural } from '@/lib/plural';
import { tagMutations, tagQueries } from '../api/queries';
import type { Tag } from '../api/types';
import { tagInputSchema } from '../schemas/category';

function useTagRefresh() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: tagQueries.all() });
    void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
  };
}

export function TagList({ canManage }: { canManage: boolean }) {
  const { data: tags } = useSuspenseQuery(tagQueries.list());
  const refresh = useTagRefresh();
  const [search, setSearch] = useState('');
  const [renaming, setRenaming] = useState<Tag | null>(null);
  const [deleting, setDeleting] = useState<Tag | null>(null);
  const matches = tags.filter((tag) => tag.name.includes(search.trim().toLowerCase()));

  const remove = useMutation({
    ...tagMutations.remove(),
    onSuccess: () => {
      toast.success(`“${deleting?.name}” deleted`);
      setDeleting(null);
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t delete this tag. Try again.')),
    onSettled: refresh
  });

  return (
    <div className='flex max-w-2xl flex-col gap-5'>
      {canManage && <AddTagForm />}
      {tags.length > 0 && (
        <Input
          type='search'
          aria-label='Search tags'
          placeholder='Search tags'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      {matches.length === 0 ? (
        <ListEmpty
          icon='tag'
          title={tags.length === 0 ? 'No tags yet' : 'No tags match'}
          description={
            tags.length === 0
              ? 'Tags describe topics that cut across categories, such as “negotiation”.'
              : 'Try a shorter word, or add it as a new tag.'
          }
        />
      ) : (
        <ul className='divide-y rounded-lg border'>
          {matches.map((tag) => (
            <li key={tag.id} className='flex items-center gap-2 py-1.5 pr-1.5 pl-4'>
              <span className='min-w-0 flex-1 truncate font-medium'>{tag.name}</span>
              <span className='text-muted-foreground text-sm tabular-nums'>
                {tag.bookCount === 0 ? 'No books' : plural(tag.bookCount, 'book')}
              </span>
              {canManage && (
                <>
                  <Button
                    variant='ghost'
                    size='icon'
                    aria-label={`Rename ${tag.name}`}
                    onClick={() => setRenaming(tag)}
                  >
                    <Icons.edit />
                  </Button>
                  <Button
                    variant='ghost'
                    size='icon'
                    aria-label={`Delete ${tag.name}`}
                    className='hover:text-destructive'
                    onClick={() => setDeleting(tag)}
                  >
                    <Icons.trash />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {renaming && <RenameTagDialog tag={renaming} onClose={() => setRenaming(null)} />}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.name}”?`}
        description={
          deleting?.bookCount
            ? `${plural(deleting.bookCount, 'book')} will lose this tag. This can’t be undone.`
            : 'No books use it. This can’t be undone.'
        }
        confirmLabel='Delete tag'
        destructive
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id)}
      />
    </div>
  );
}

function AddTagForm() {
  const refresh = useTagRefresh();
  const mutation = useMutation({
    ...tagMutations.create(),
    onSuccess: ({ name }) => {
      toast.success(`“${name}” added`);
      form.reset();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t add this tag. Try again.')),
    onSettled: refresh
  });
  const form = useAppForm({
    defaultValues: { name: '' },
    validators: { onSubmit: tagInputSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation.mutateAsync(tagInputSchema.parse(value).name).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='grid grid-cols-[1fr_auto] items-start gap-2'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField
        name='name'
        children={(field) => <field.TextField label='New tag' autoComplete='off' />}
      />
      <div className='pt-6.5'>
        <form.AppForm>
          <form.SubmitButton loadingLabel='Adding tag'>Add tag</form.SubmitButton>
        </form.AppForm>
      </div>
    </form>
  );
}

function RenameTagDialog({ tag, onClose }: { tag: Tag; onClose: () => void }) {
  const refresh = useTagRefresh();
  const mutation = useMutation({
    ...tagMutations.rename(),
    onSuccess: ({ name }) => {
      toast.success(`Renamed to “${name}”`);
      onClose();
    },
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t rename this tag. Try again.')),
    onSettled: refresh
  });
  const form = useAppForm({
    defaultValues: { name: tag.name },
    validators: { onSubmit: tagInputSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      mutation
        .mutateAsync({ id: tag.id, name: tagInputSchema.parse(value).name })
        .catch(() => undefined)
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          noValidate
          className='contents'
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>Rename tag</DialogTitle>
            <DialogDescription>
              {tag.bookCount > 0
                ? `The new name shows on ${plural(tag.bookCount, 'book')}.`
                : 'No books use this tag yet.'}
            </DialogDescription>
          </DialogHeader>
          <form.AppField
            name='name'
            children={(field) => <field.TextField label='Name' autoComplete='off' />}
          />
          <DialogFooter>
            <DialogClose render={<Button variant='outline' />}>Cancel</DialogClose>
            <form.AppForm>
              <form.SubmitButton loadingLabel='Renaming'>Rename</form.SubmitButton>
            </form.AppForm>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
