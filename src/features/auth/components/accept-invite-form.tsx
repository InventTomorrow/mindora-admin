'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { FieldGroup } from '@/components/ui/field';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { authMutations } from '../api/queries';
import { inviteSetupSchema, inviteSignInSchema } from '../schemas/auth';
import { NewPasswordFields } from './new-password-fields';
import { DashboardRedirect } from './dashboard-redirect';

interface InviteProps {
  token: string;
  email: string;
}

function InviteError({ error }: { error: Error | null }) {
  if (!error) return null;
  const expired = hasErrorCode(error, 'INVITE_NOT_FOUND') || hasErrorCode(error, 'INVITE_INVALID');
  return (
    <Alert variant='destructive'>
      <Icons.alertCircle />
      <AlertTitle>
        {expired
          ? 'This invitation is no longer valid. Ask a Super Admin for a new one.'
          : getErrorMessage(error, 'Couldn’t join the team. Try again.')}
      </AlertTitle>
    </Alert>
  );
}

export function InviteSignInForm({ token, email }: InviteProps) {
  const join = useMutation(authMutations.acceptInvite());
  const form = useAppForm({
    defaultValues: { password: '' },
    validators: { onSubmit: inviteSignInSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      join.mutateAsync({ token, password: value.password }).catch(() => undefined)
  });
  if (join.isSuccess) return <DashboardRedirect />;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <InviteError error={join.error} />
        <input type='hidden' name='username' autoComplete='username' value={email} readOnly />
        <form.AppField
          name='password'
          children={(field) => (
            <field.TextField
              label='Password'
              type='password'
              autoComplete='current-password'
              placeholder='Enter your Mindora password'
              className='h-10'
            />
          )}
        />
        <Link
          href={'/auth/reset-password?invite=' + encodeURIComponent(token)}
          className='-mt-2 self-end text-sm font-medium underline-offset-4 hover:underline'
        >
          Forgot password?
        </Link>
        <form.AppForm>
          <form.SubmitButton size='lg' className='h-10 w-full' loadingLabel='Joining the team'>
            Sign in and join
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}

export function InviteSetupForm({ token, email }: InviteProps) {
  const join = useMutation(authMutations.acceptInvite());
  const form = useAppForm({
    defaultValues: { name: '', password: '', confirmation: '' },
    validators: { onSubmit: inviteSetupSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) =>
      join.mutateAsync({ token, name: value.name, password: value.password }).catch(() => undefined)
  });
  if (join.isSuccess) return <DashboardRedirect />;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <InviteError error={join.error} />
        <input type='hidden' name='username' autoComplete='username' value={email} readOnly />
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField
              label='Full name'
              placeholder='e.g. Alex Morgan'
              icon={Icons.user}
              autoComplete='name'
              className='h-10'
            />
          )}
        />
        <NewPasswordFields
          form={form}
          fields={{ password: 'password', confirmation: 'confirmation' }}
        />
        <form.AppForm>
          <form.SubmitButton size='lg' className='h-10 w-full' loadingLabel='Joining the team'>
            Set password and join
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
