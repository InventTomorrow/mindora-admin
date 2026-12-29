'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { MutationError } from '@/components/forms/mutation-error';
import { Icons } from '@/components/icons';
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
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { userQueries } from '../api/queries';
import { useStaffVerification } from '@/features/auth/components/use-staff-verification';
import { createUser, updateUser } from '../api/service';
import type { User } from '../api/types';
import { userInputSchema, type UserFormValues } from '../schemas/user';

export function AddUser() {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button />}>
        <Icons.add /> Add a user
      </SheetTrigger>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-md'>
        <UserForm onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

export function EditUser({
  user,
  open,
  onClose
}: {
  user: User;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className='data-[side=right]:w-full sm:data-[side=right]:max-w-md'>
        <UserForm user={user} onDone={onClose} />
      </SheetContent>
    </Sheet>
  );
}

function UserForm({ user, onDone }: { user?: User; onDone: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { verify, confirmation } = useStaffVerification();
  const mutation = useMutation({
    mutationFn: (values: UserFormValues) => {
      const { emailVerified, ...fields } = userInputSchema.parse(values);
      return user
        ? updateUser({ ...fields, id: user.id })
        : verify(() => createUser({ ...fields, emailVerified }));
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(userQueries.detail(saved.id).queryKey, saved);
      if (saved.emailSent === false) {
        toast.warning(
          user
            ? 'Account saved. Email delivery failed.'
            : 'Account created. Generate or resend a password link from Password setup.'
        );
        if (!user) router.push(`/dashboard/users/${saved.id}`);
      } else if (!user) {
        toast.success(
          saved.emailQueued
            ? `${saved.name} added. Password email queued for delivery.`
            : `${saved.name} added. We emailed them a link to choose a password.`
        );
        router.push(`/dashboard/users/${saved.id}`);
      } else if (saved.email === user.email) {
        toast.success('Changes saved');
      } else {
        toast.success(
          saved.emailQueued
            ? `Changes saved. Verification email queued for ${saved.email}.`
            : `Changes saved. We emailed ${saved.email} a link to verify it.`
        );
      }
      onDone();
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: userQueries.all() })
  });
  const defaultValues: UserFormValues = {
    name: user?.name ?? '',
    email: user?.email ?? '',
    emailVerified: false
  };
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: userInputSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => mutation.mutateAsync(value).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='flex h-full min-h-0 flex-col'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <SheetHeader>
        <SheetTitle>{user ? `Edit ${user.name}` : 'Add a user'}</SheetTitle>
        <SheetDescription>
          {user
            ? 'Their name shows in the app and on their invoices.'
            : 'They can read in the mobile app. To add someone who works here, invite them under Team and roles.'}
        </SheetDescription>
      </SheetHeader>
      <FieldGroup className='min-h-0 flex-1 overflow-y-auto p-4'>
        <MutationError
          error={mutation.error}
          fallback={`Couldn’t ${user ? 'save these changes' : 'add this user'}. Try again.`}
        />
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField
              label='Name'
              placeholder='e.g. Alex Morgan'
              required
              autoComplete='off'
            />
          )}
        />
        <form.AppField
          name='email'
          children={(field) => (
            <field.TextField
              label='Email'
              type='email'
              placeholder='reader@example.com'
              icon={Icons.mail}
              required
              autoComplete='off'
              description={
                user
                  ? 'They sign in with it. A new address has to be verified again.'
                  : 'They sign in with it. We send a link to it so they can choose a password.'
              }
            />
          )}
        />
        {!user && (
          <form.AppField
            name='emailVerified'
            children={(field) => (
              <field.SwitchField
                label='This email is already verified'
                description='Turn on only if you know it belongs to them. Otherwise they verify it themselves.'
              />
            )}
          />
        )}
      </FieldGroup>
      <SheetFooter className='flex-row justify-end border-t'>
        <SheetClose render={<Button type='button' variant='outline' />}>Cancel</SheetClose>
        <form.AppForm>
          <form.SubmitButton loadingLabel={user ? 'Saving' : 'Adding'}>
            {user ? 'Save changes' : 'Add user'}
          </form.SubmitButton>
        </form.AppForm>
      </SheetFooter>
      {confirmation}
    </form>
  );
}
