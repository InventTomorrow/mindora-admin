'use client';

import { useMutation } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { FieldGroup } from '@/components/ui/field';
import { HOME_PATH } from '@/config/nav-config';
import { getErrorMessage } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { acceptInvite } from '../api/service';
import { acceptInviteSchema, MIN_PASSWORD_LENGTH } from '../schemas/auth';

export function AcceptInviteForm({ token, email }: { token: string; email: string }) {
  const mutation = useMutation({
    mutationFn: acceptInvite,
    onSuccess: () => window.location.assign(HOME_PATH)
  });
  const form = useAppForm({
    defaultValues: { token, name: '', password: '' },
    validators: { onSubmit: acceptInviteSchema },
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
        {mutation.error && (
          <Alert variant='destructive'>
            <Icons.alertCircle />
            <AlertTitle>
              {getErrorMessage(mutation.error, 'Couldn’t create your account. Try again.')}
            </AlertTitle>
          </Alert>
        )}
        {/* Lets password managers save the right username */}
        <input type='hidden' name='username' autoComplete='username' value={email} readOnly />
        <form.AppField
          name='name'
          children={(field) => (
            <field.TextField label='Full name' autoComplete='name' className='h-10' />
          )}
        />
        <form.AppField
          name='password'
          children={(field) => (
            <field.TextField
              label='Password'
              type='password'
              autoComplete='new-password'
              description={`At least ${MIN_PASSWORD_LENGTH} characters.`}
              className='h-10'
            />
          )}
        />
        <form.AppForm>
          <form.SubmitButton size='lg' className='h-10 w-full' loadingLabel='Creating your account'>
            Create account
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}
