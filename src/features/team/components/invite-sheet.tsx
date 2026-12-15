'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import type { StaffRole } from '@/lib/permissions';
import { teamMutations, teamQueries } from '../api/queries';
import { ROLE_CARDS } from '../constants/options';
import { inviteSchema } from '../schemas/team';

export function InviteSheet() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button />}>
        <Icons.invite /> Invite someone
      </SheetTrigger>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-md'>
        {open && <InviteForm onDone={() => setOpen(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function InviteForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    ...teamMutations.invite(),
    onSuccess: ({ email }) => {
      toast.success(`Invite sent to ${email}`);
      onDone();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: teamQueries.all() })
  });
  const form = useAppForm({
    defaultValues: { email: '', role: 'CONTENT_EDITOR' as StaffRole },
    validators: { onSubmit: inviteSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => mutation.mutateAsync(inviteSchema.parse(value)).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='flex h-full flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <SheetHeader>
        <SheetTitle>Invite someone</SheetTitle>
        <SheetDescription>
          They’ll get an email with a link to set up their account.
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className='flex-1 overflow-y-auto p-4'>
        {mutation.error && (
          <Alert variant='destructive'>
            <Icons.alertCircle />
            <AlertTitle>
              {getErrorMessage(mutation.error, 'Couldn’t send the invite. Try again.')}
            </AlertTitle>
          </Alert>
        )}
        <form.AppField
          name='email'
          children={(field) => (
            <field.TextField label='Work email' type='email' autoComplete='off' />
          )}
        />
        <form.AppField
          name='role'
          children={(field) => <field.ChoiceCardsField label='Role' options={ROLE_CARDS} />}
        />
      </FieldGroup>
      <SheetFooter className='flex-row justify-end border-t'>
        <SheetClose render={<Button variant='outline' />}>Cancel</SheetClose>
        <form.AppForm>
          <form.SubmitButton loadingLabel='Sending invite'>Send invite</form.SubmitButton>
        </form.AppForm>
      </SheetFooter>
    </form>
  );
}
