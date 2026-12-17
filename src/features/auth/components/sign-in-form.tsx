'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { FieldGroup } from '@/components/ui/field';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { signIn } from '../api/service';
import { signInSchema } from '../schemas/auth';
import { DashboardRedirect } from './dashboard-redirect';

export function SignInForm({ nextPath }: { nextPath: string }) {
  const mutation = useMutation({ mutationFn: signIn });
  const form = useAppForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: signInSchema },
    onSubmitInvalid: focusFirstError,
    // The failure is shown below, so the rejection stops here
    onSubmit: ({ value }) => mutation.mutateAsync(value).catch(() => undefined)
  });

  if (mutation.isSuccess) return <DashboardRedirect destination={nextPath} />;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        {mutation.error && (
          <Alert variant='destructive'>
            <Icons.alertCircle />
            <AlertTitle>
              {getErrorMessage(mutation.error, 'Couldn’t sign you in. Try again.')}
            </AlertTitle>
          </Alert>
        )}
        <form.AppField
          name='email'
          children={(field) => (
            <field.TextField
              label='Email'
              type='email'
              placeholder='you@company.com'
              autoComplete='username'
              className='h-10'
            />
          )}
        />
        <form.AppField
          name='password'
          children={(field) => (
            <field.TextField
              label='Password'
              type='password'
              placeholder='Enter your password'
              autoComplete='current-password'
              className='h-10'
            />
          )}
        />
        <Link
          href='/auth/reset-password'
          className='-mt-2 self-end text-sm font-medium underline-offset-4 hover:underline'
        >
          Forgot password?
        </Link>
        <form.AppForm>
          <form.SubmitButton size='lg' className='h-10 w-full' loadingLabel='Signing in'>
            Sign in
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
