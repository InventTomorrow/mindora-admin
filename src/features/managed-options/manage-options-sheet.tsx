'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent, type ReactElement } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { MutationError } from '@/components/forms/mutation-error';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { planQueries } from '@/features/billing/api/queries';
import { bookQueries } from '@/features/books/api/queries';
import {
  createOption,
  deleteOption,
  managedOptionQueries,
  OPTION_GROUPS,
  updateOption,
  type ManagedOption,
  type OptionGroup
} from './api';

export function ManageOptionsSheet({
  group,
  trigger,
  onAdded
}: {
  group: OptionGroup;
  trigger: ReactElement;
  onAdded?: (option: ManagedOption) => void;
}) {
  const copy = OPTION_GROUPS[group];

  return (
    <Sheet>
      <SheetTrigger render={trigger} />
      <SheetContent className='gap-0 data-[side=right]:w-full sm:data-[side=right]:max-w-xl'>
        <SheetHeader className='shrink-0 border-b pr-12'>
          <SheetTitle>{copy.title}</SheetTitle>
          <SheetDescription>{copy.description}</SheetDescription>
        </SheetHeader>
        <OptionsEditor group={group} onAdded={onAdded} />
      </SheetContent>
    </Sheet>
  );
}

function OptionsEditor({
  group,
  onAdded
}: {
  group: OptionGroup;
  onAdded?: (option: ManagedOption) => void;
}) {
  const queryClient = useQueryClient();
  const query = managedOptionQueries.list(group);
  const { data, isError, refetch } = useQuery(query);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [removing, setRemoving] = useState<ManagedOption | null>(null);
  const id = useId();
  const { noun } = OPTION_GROUPS[group];

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: query.queryKey });
    void queryClient.invalidateQueries({
      queryKey: group === 'plan-features' ? planQueries.all() : bookQueries.all()
    });
  }

  function put(option: ManagedOption) {
    queryClient.setQueryData(query.queryKey, (previous) =>
      [...(previous ?? []).filter((row) => row.id !== option.id), option].toSorted((a, b) =>
        a.name.localeCompare(b.name)
      )
    );
  }

  const add = useMutation({
    mutationFn: () => createOption(group, { name, ...(group === 'languages' && { code }) }),
    onSuccess: (option) => {
      put(option);
      onAdded?.(option);
      setName('');
      setCode('');
      refresh();
    }
  });
  const change = useMutation({
    mutationFn: ({ id, ...input }: { id: string; name?: string; visible?: boolean }) =>
      updateOption(group, id, input),
    onSuccess: (option) => {
      put(option);
      if (editing?.id === option.id) setEditing(null);
      refresh();
    }
  });
  const remove = useMutation({
    mutationFn: (id: string) => deleteOption(group, id),
    onSuccess: (_, id) => {
      queryClient.setQueryData(query.queryKey, (previous) =>
        previous?.filter((row) => row.id !== id)
      );
      refresh();
    },
    onSettled: () => setRemoving(null)
  });
  const busy = add.isPending || change.isPending || remove.isPending;

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (name.trim() && !busy) add.mutate();
  }

  return (
    <>
      <div className='min-h-0 flex-1 overflow-y-auto px-4 py-3'>
        <MutationError
          error={change.error ?? remove.error}
          fallback={`Couldn’t update the ${noun}.`}
        />
        {isError && !data ? (
          <div className='flex flex-col items-start gap-2 py-3'>
            <p role='alert' className='text-sm'>
              Couldn’t load these options.
            </p>
            <Button variant='outline' onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : !data ? (
          <Skeleton className='h-24 w-full' />
        ) : data.length === 0 ? (
          <p className='text-muted-foreground py-3 text-sm'>Add the first {noun} below.</p>
        ) : (
          <ul className='divide-y'>
            {data.map((option) => (
              <li key={option.id} className='flex flex-wrap items-center gap-3 py-3'>
                {editing?.id === option.id ? (
                  <form
                    className='flex w-full flex-wrap items-center gap-2'
                    onSubmit={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      if (editing.name.trim() && !busy) change.mutate(editing);
                    }}
                  >
                    <Field className='min-w-40 flex-1'>
                      <FieldLabel className='sr-only' htmlFor={`${id}-edit`}>
                        Name
                      </FieldLabel>
                      <Input
                        id={`${id}-edit`}
                        value={editing.name}
                        onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                        autoFocus
                      />
                    </Field>
                    <Button size='sm' type='submit' disabled={busy || !editing.name.trim()}>
                      Save
                    </Button>
                    <Button
                      size='sm'
                      type='button'
                      variant='outline'
                      onClick={() => setEditing(null)}
                    >
                      Cancel
                    </Button>
                  </form>
                ) : (
                  <>
                    <div className='min-w-0 flex-1'>
                      <p className='wrap-anywhere font-medium'>{option.name}</p>
                      <div className='flex flex-wrap items-center gap-2'>
                        {group === 'languages' && (
                          <span className='text-muted-foreground text-xs'>{option.key}</span>
                        )}
                        {!option.visible && <Badge variant='outline'>Hidden</Badge>}
                      </div>
                    </div>
                    <Switch
                      size='sm'
                      checked={option.visible}
                      disabled={busy}
                      aria-label={`Show ${option.name}`}
                      onCheckedChange={(visible) => change.mutate({ id: option.id, visible })}
                    />
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      aria-label={`Edit ${option.name}`}
                      onClick={() => setEditing(option)}
                    >
                      <Icons.edit />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      aria-label={`Delete ${option.name}`}
                      onClick={() => setRemoving(option)}
                    >
                      <Icons.trash />
                    </Button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <form className='shrink-0 border-t p-4' onSubmit={submit}>
        <FieldGroup className='gap-3'>
          <MutationError error={add.error} fallback={`Couldn’t add the ${noun}.`} />
          <div className='flex flex-wrap items-end gap-2'>
            <Field className='min-w-36 flex-1'>
              <FieldLabel htmlFor={`${id}-name`}>New {noun}</FieldLabel>
              <Input
                id={`${id}-name`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={group === 'audiences' ? 200 : 80}
              />
            </Field>
            {group === 'languages' && (
              <Field className='w-28'>
                <FieldLabel htmlFor={`${id}-code`}>Code</FieldLabel>
                <Input
                  id={`${id}-code`}
                  placeholder='e.g. it'
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  required
                  maxLength={35}
                />
              </Field>
            )}
            <Button
              type='submit'
              disabled={busy || !name.trim() || (group === 'languages' && !code.trim())}
            >
              <Icons.add data-icon='inline-start' /> Add {noun}
            </Button>
          </div>
        </FieldGroup>
      </form>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Delete ${removing?.name ?? noun}?`}
        description={
          group === 'plan-features'
            ? 'This removes the feature from all plans that include it.'
            : 'Options used by existing books can be hidden instead.'
        }
        confirmLabel='Delete'
        loading={remove.isPending}
        destructive
        onConfirm={() => removing && remove.mutate(removing.id)}
      />
    </>
  );
}
