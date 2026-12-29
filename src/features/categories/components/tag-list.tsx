'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { parseAsInteger, parseAsString, useQueryStates } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { IconInput } from '@/components/forms/icon-input';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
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
import { Skeleton } from '@/components/ui/skeleton';
import { useCan } from '@/features/auth/components/user-provider';
import { bookQueries } from '@/features/books/api/queries';
import { useDebounce } from '@/hooks/use-debounce';
import { useIsClient } from '@/hooks/use-is-client';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { plural } from '@/lib/plural';
import { tagMutations, tagQueries } from '../api/queries';
import type { Tag } from '../api/types';
import { tagInputSchema } from '../schemas/category';
import { TaxonomyPagination } from './taxonomy-pagination';

const GRID = 'grid grid-cols-1 gap-3 @min-[20rem]:grid-cols-2 @3xl:grid-cols-3';
type TagFilters = { page: number; q: string };
type ChangeTagFilters = (
  change: Partial<TagFilters>,
  options?: { history: 'push' | 'replace' }
) => void;

function useTagRefresh() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: tagQueries.all() });
    void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
  };
}

export function TagsView() {
  const isClient = useIsClient();
  const canManage = useCan('categories.manage');
  const [filters, setFilters] = useQueryStates({
    page: parseAsInteger.withDefault(1),
    q: parseAsString.withDefault('')
  });

  return (
    <PageContainer
      pageTitle='Tags'
      pageDescription='Topics that cut across categories. A book can have several.'
      isLoading={!isClient}
    >
      <TagList canManage={canManage} pagination={{ filters, onChange: setFilters }} />
    </PageContainer>
  );
}

export function TagList({
  canManage,
  pagination
}: {
  canManage: boolean;
  pagination?: { filters: TagFilters; onChange: ChangeTagFilters };
}) {
  const refresh = useTagRefresh();
  const [localFilters, setLocalFilters] = useState<TagFilters>({ page: 1, q: '' });
  const { page, q } = pagination?.filters ?? localFilters;
  const setFilters: ChangeTagFilters =
    pagination?.onChange ??
    ((change) => setLocalFilters((previous) => ({ ...previous, ...change })));
  const search = q.slice(0, 60).trim();
  const debouncedSearch = useDebounce(search, 250);
  const searching = search !== debouncedSearch;
  const { data, isPending, isPlaceholderData, isError, error, refetch } = useQuery({
    ...tagQueries.page(Math.max(1, page), debouncedSearch),
    enabled: !searching,
    placeholderData: keepPreviousData
  });
  const loading = searching || isPending || isPlaceholderData;
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<Tag | null>(null);
  const [deleting, setDeleting] = useState<Tag | null>(null);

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
    <>
      <div className='@container flex min-w-0 flex-col gap-4'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <IconInput
            className='max-w-sm min-w-36 flex-1'
            type='search'
            icon={Icons.search}
            aria-label='Search tags'
            placeholder='Search tags'
            maxLength={60}
            value={q}
            onChange={(event) => setFilters({ q: event.target.value, page: 1 })}
          />
          {canManage && (
            <Button onClick={() => setAdding(true)}>
              <Icons.add data-icon='inline-start' /> Add a tag
            </Button>
          )}
        </div>
        <TaxonomyPagination
          result={data}
          label='tags'
          pending={loading}
          onPageChange={(page, options) => setFilters({ page }, options)}
        />
        {loading || (data && data.total > 0 && !data.items.length) ? (
          <div role='status' aria-label='Loading tags' className={GRID}>
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className='h-18 rounded-lg' />
            ))}
          </div>
        ) : isError ? (
          <ListEmpty
            icon='alertCircle'
            title='Couldn’t load tags'
            description={getErrorMessage(error, 'Try loading the tags again.')}
            action={
              <Button variant='outline' onClick={() => void refetch()}>
                Retry
              </Button>
            }
          />
        ) : data.items.length === 0 ? (
          <ListEmpty
            icon='tag'
            title={search ? 'No tags match' : 'No tags yet'}
            description={
              search
                ? 'Try a shorter word or clear your search.'
                : 'Tags describe topics that cut across categories, such as “negotiation”.'
            }
          />
        ) : (
          <ul aria-label='Tags' className={GRID}>
            {data.items.map((tag) => (
              <li key={tag.id} className='@container bg-card min-w-0 rounded-lg border px-3 py-2.5'>
                <div className='grid h-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-1'>
                  <p className='col-span-full self-end font-medium wrap-anywhere @min-[12rem]:col-span-1'>
                    {tag.name}
                  </p>
                  <p className='text-muted-foreground text-sm tabular-nums @min-[12rem]:col-start-1 @min-[12rem]:self-start'>
                    {tag.bookCount === 0 ? 'No books' : plural(tag.bookCount, 'book')}
                  </p>
                  {canManage && (
                    <div className='col-start-2 flex @min-[12rem]:row-span-2 @min-[12rem]:row-start-1'>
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
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {adding && <AddTagDialog onClose={() => setAdding(false)} />}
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
    </>
  );
}

function AddTagDialog({ onClose }: { onClose: () => void }) {
  const refresh = useTagRefresh();
  const mutation = useMutation({
    ...tagMutations.create(),
    onSuccess: ({ name }) => {
      toast.success(`“${name}” added`);
      onClose();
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form
          noValidate
          className='contents'
          onSubmit={(event) => {
            event.preventDefault();
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>Add a tag</DialogTitle>
            <DialogDescription>
              Use a short topic name that can apply to several books.
            </DialogDescription>
          </DialogHeader>
          <form.AppField
            name='name'
            children={(field) => (
              <field.TextField
                label='Tag name'
                placeholder='e.g. decision making'
                autoComplete='off'
                required
              />
            )}
          />
          <DialogFooter>
            <DialogClose render={<Button type='button' variant='outline' />}>Cancel</DialogClose>
            <form.AppForm>
              <form.SubmitButton loadingLabel='Adding tag'>Add tag</form.SubmitButton>
            </form.AppForm>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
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
            children={(field) => (
              <field.TextField label='Name' placeholder='e.g. decision making' autoComplete='off' />
            )}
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
