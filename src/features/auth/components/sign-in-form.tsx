'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { StaffSignIn } from '../api/types';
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
  const [factor, setFactor] = useState<Extract<StaffSignIn, { mfa: string }> | null>(null);
  const [code, setCode] = useState('');
  const [done, setDone] = useState(false);
  const mutation = useMutation({
    mutationFn: signIn,
    gcTime: 0,
    onSuccess: (result) => {
      if ('mfa' in result) {
        setCode('');
        setFactor(result);
      } else if (!('recoveryCodes' in result)) setDone(true);
    }
  });
  const form = useAppForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: signInSchema },
    onSubmitInvalid: focusFirstError,
    // The failure is shown below, so the rejection stops here
    onSubmit: ({ value }) =>
      mutation
        .mutateAsync({
          ...value,
          ...(factor && { code, ...(factor.mfa === 'enroll' && { enrollment: factor.enrollment }) })
        })
        .catch(() => undefined)
  });

  if (done) return <DashboardRedirect destination={nextPath} />;
  if (mutation.data && 'recoveryCodes' in mutation.data)
    return (
      <div className='flex flex-col gap-4'>
        <h2 className='text-base font-semibold'>Save your recovery codes</h2>
        <p className='text-muted-foreground text-sm'>
          Each code works once if you lose access to your authenticator. Store them in your password
          manager.
        </p>
        <ul className='grid gap-2 rounded-md border p-3'>
          {mutation.data.recoveryCodes.map((value) => (
            <li key={value} className='font-mono text-xs break-all'>
              {value}
            </li>
          ))}
        </ul>
        <Button
          onClick={() => {
            mutation.reset();
            form.reset();
            setDone(true);
          }}
        >
          Continue to dashboard
        </Button>
      </div>
    );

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
        {factor ? (
          <>
            {factor.mfa === 'enroll' && (
              <Field>
                <FieldLabel htmlFor='authenticator-secret'>Authenticator setup key</FieldLabel>
                <Input
                  id='authenticator-secret'
                  readOnly
                  value={factor.secret}
                  onFocus={(event) => event.target.select()}
                />
                <p className='text-muted-foreground text-sm'>
                  Add a time-based account in your authenticator app using this key, then enter the
                  code it shows.
                </p>
              </Field>
            )}
            <Field>
              <FieldLabel htmlFor='staff-code'>
                {factor.mfa === 'enroll' ? 'Authenticator code' : 'Authenticator or recovery code'}
              </FieldLabel>
              <Input
                id='staff-code'
                autoComplete='one-time-code'
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
              />
            </Field>
            <Button
              type='button'
              variant='ghost'
              onClick={() => {
                mutation.reset();
                setCode('');
                setFactor(null);
              }}
            >
              Start over
            </Button>
          </>
        ) : (
          <>
            <form.AppField
              name='email'
              children={(field) => (
                <field.TextField
                  label='Email'
                  type='email'
                  icon={Icons.mail}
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
          </>
        )}
        <form.AppForm>
          <form.SubmitButton
            size='lg'
            className='h-10 w-full'
            loadingLabel='Signing in'
            disabled={!!factor && code.trim().length < 6}
          >
            {factor ? 'Confirm sign-in' : 'Sign in'}
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
