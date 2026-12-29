'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { FactList } from '@/components/fact-list';
import { MutationError } from '@/components/forms/mutation-error';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { UnsavedChangesWarning } from '@/components/unsaved-changes/store';
import { MIN_PASSWORD_LENGTH } from '@/features/auth/schemas/auth';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '@/lib/permissions';
import { plural } from '@/lib/plural';
import { accountMutations, accountQueries } from '../api/queries';
import type { Account } from '../api/types';
import { passwordFormSchema, profileSchema } from '../schemas/account';

export function ProfileView() {
  const { data: account } = useSuspenseQuery(accountQueries.profile());
  return (
    <div className='flex max-w-2xl flex-col gap-8'>
      <section aria-label='About you' className='flex flex-col gap-4'>
        <NameForm account={account} />
        <FactList
          facts={[
            ['Email', account.email],
            ['Role', `${ROLE_LABELS[account.role]}. ${ROLE_DESCRIPTIONS[account.role]}`]
          ]}
        />
        <p className='text-muted-foreground text-sm'>
          Ask a Super Admin if your email or role has to change.
        </p>
      </section>
      <Section title='Password' description='Changing it signs you out everywhere else.'>
        <PasswordForm />
      </Section>
      <Section
        title='Where you’re signed in'
        description={
          account.otherSessions
            ? `Here, and in ${plural(account.otherSessions, 'other place')}.`
            : 'Only here.'
        }
      >
        {account.otherSessions > 0 && <SignOutElsewhere />}
      </Section>
    </div>
  );
}

function Section({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className='flex flex-col items-start gap-4 border-t pt-8'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-base font-semibold'>{title}</h2>
        <p className='text-muted-foreground text-sm'>{description}</p>
      </div>
      {children}
    </section>
  );
}

/** Every change answers with the account as it is now. */
function useKeepAccount() {
  const queryClient = useQueryClient();
  return (account: Account) => queryClient.setQueryData(accountQueries.profile().queryKey, account);
}

function NameForm({ account }: { account: Account }) {
  const router = useRouter();
  const keepAccount = useKeepAccount();
  const mutation = useMutation({
    ...accountMutations.updateProfile(),
    onSuccess: (saved) => {
      keepAccount(saved);
      form.reset({ name: saved.name });
      toast.success('Name saved');
      // The sidebar gets the name from the server
      router.refresh();
    }
  });
  const form = useAppForm({
    defaultValues: { name: account.name },
    validators: { onSubmit: profileSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => mutation.mutateAsync(value).catch(() => undefined)
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <MutationError error={mutation.error} fallback='Couldn’t save your name. Try again.' />
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField
              label='Full name'
              placeholder='e.g. Alex Morgan'
              icon={Icons.user}
              required
              autoComplete='name'
              description='Your team sees it next to your work.'
            />
          )}
        />
        <form.Subscribe selector={(state) => !state.isDefaultValue}>
          {(isDirty) => (
            <div>
              <UnsavedChangesWarning isDirty={isDirty} />
              <form.AppForm>
                <form.SubmitButton disabled={!isDirty} loadingLabel='Saving'>
                  Save name
                </form.SubmitButton>
              </form.AppForm>
            </div>
          )}
        </form.Subscribe>
      </FieldGroup>
    </form>
  );
}

const NO_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' };

function PasswordForm() {
  const keepAccount = useKeepAccount();
  const mutation = useMutation({
    ...accountMutations.changePassword(),
    onSuccess: (account) => {
      keepAccount(account);
      form.reset();
      toast.success('Password changed');
    }
  });
  const form = useAppForm({
    defaultValues: NO_PASSWORDS,
    validators: { onSubmit: passwordFormSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value: { currentPassword, newPassword } }) =>
      mutation.mutateAsync({ currentPassword, newPassword }).catch(() => undefined)
  });

  return (
    <form
      noValidate
      className='w-full'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <MutationError
          error={mutation.error}
          fallback='Couldn’t change your password. Try again.'
        />
        <form.AppField
          name='currentPassword'
          children={(field) => (
            <field.TextField
              label='Current password'
              placeholder='Enter your current password'
              required
              type='password'
              autoComplete='current-password'
            />
          )}
        />
        <form.AppField
          name='newPassword'
          children={(field) => (
            <field.TextField
              label='New password'
              placeholder='Choose a new password'
              required
              type='password'
              autoComplete='new-password'
              description={`At least ${MIN_PASSWORD_LENGTH} characters.`}
            />
          )}
        />
        <form.AppField
          name='confirmPassword'
          children={(field) => (
            <field.TextField
              label='New password again'
              placeholder='Re-enter your new password'
              required
              type='password'
              autoComplete='new-password'
            />
          )}
        />
        <div>
          <form.AppForm>
            <form.SubmitButton loadingLabel='Changing'>Change password</form.SubmitButton>
          </form.AppForm>
        </div>
      </FieldGroup>
    </form>
  );
}

function SignOutElsewhere() {
  const keepAccount = useKeepAccount();
  const [isAsking, setIsAsking] = useState(false);
  const mutation = useMutation({
    ...accountMutations.endOtherSessions(),
    onSuccess: (account) => {
      keepAccount(account);
      setIsAsking(false);
      toast.success('Signed out everywhere else');
    },
    onError: (error) =>
      toast.error(getErrorMessage(error, 'Couldn’t sign you out elsewhere. Try again.'))
  });
  return (
    <>
      <Button variant='outline' onClick={() => setIsAsking(true)}>
        <Icons.logout /> Sign out everywhere else
      </Button>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title='Sign out everywhere else?'
        description='You stay signed in here. Unsaved work in other windows may be lost.'
        confirmLabel='Sign out everywhere else'
        loading={mutation.isPending}
        onConfirm={() => mutation.mutate()}
      />
    </>
  );
}
