'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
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
import { getErrorMessage } from '@/lib/api-error';
import { useAppForm } from '@/lib/form';
import { ROLE_LABELS } from '@/lib/permissions';
import { teamMutations, teamQueries } from '../api/queries';
import type { TeamMember } from '../api/types';
import { ROLE_CARDS } from '../constants/options';

export function ChangeRoleDialog({
  member,
  open,
  onOpenChange
}: {
  member: TeamMember;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const name = member.name ?? member.email;
  const mutation = useMutation({
    ...teamMutations.update(),
    onSuccess: ({ role }) => {
      toast.success(`${name} is now a ${ROLE_LABELS[role]}`);
      onOpenChange(false);
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, `Couldn’t change ${name}’s role. Try again.`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: teamQueries.all() })
  });
  const form = useAppForm({
    defaultValues: { role: member.role },
    onSubmit: ({ value }) =>
      mutation.mutateAsync({ id: member.id, change: value }).catch(() => undefined)
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-md'>
        <form
          className='contents'
          onSubmit={(e) => {
            e.preventDefault();
            void form.handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>Change role</DialogTitle>
            <DialogDescription>{name}’s new role applies straight away.</DialogDescription>
          </DialogHeader>
          <form.AppField
            name='role'
            children={(field) => <field.ChoiceCardsField label='Role' options={ROLE_CARDS} />}
          />
          <DialogFooter>
            <DialogClose render={<Button variant='outline' />}>Cancel</DialogClose>
            <form.Subscribe selector={(state) => state.values.role === member.role}>
              {(isUnchanged) => (
                <form.AppForm>
                  <form.SubmitButton disabled={isUnchanged} loadingLabel='Changing role'>
                    Change role
                  </form.SubmitButton>
                </form.AppForm>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
