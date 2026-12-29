'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { NewPasswordFields } from './new-password-fields';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import { authMutations } from '../api/queries';
import { emailLinkSchema, emailTokenSchema, resetPasswordSchema } from '../schemas/auth';
import type { EmailAction } from '../schemas/auth';

interface ResetPasswordFormProps {
  invitation: { token: string; email: string } | null;
  token?: string | string[];
}

function Heading({ title, description }: { title: string; description: string }) {
  return (
    <div className='flex flex-col gap-1.5'>
      <h1 className='text-2xl font-semibold tracking-tight'>{title}</h1>
      <p className='text-muted-foreground'>{description}</p>
    </div>
  );
}

type Submit = (input: EmailAction) => Promise<void>;

function RequestLink({
  invitation,
  clearError,
  submit
}: {
  invitation: ResetPasswordFormProps['invitation'];
  clearError?: () => void;
  submit: Submit;
}) {
  const form = useAppForm({
    defaultValues: { email: invitation?.email ?? '' },
    validators: { onSubmit: emailLinkSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => submit({ action: 'forgot-password', email: value.email })
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <form.AppField
          name='email'
          children={(field) => (
            <field.TextField
              label='Email'
              readOnly={!!invitation}
              onInput={clearError}
              type='email'
              icon={Icons.mail}
              autoComplete='email'
              placeholder='you@company.com'
              className='h-10'
            />
          )}
        />
        <form.AppForm>
          <form.SubmitButton size='lg' className='h-10 w-full' loadingLabel='Sending link'>
            Send reset link
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}

function NewPassword({ token, submit }: { token: string; submit: Submit }) {
  const form = useAppForm({
    defaultValues: { password: '', confirmation: '' },
    validators: { onSubmit: resetPasswordSchema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => submit({ action: 'reset-password', token, password: value.password })
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <FieldGroup>
        <NewPasswordFields
          form={form}
          fields={{ password: 'password', confirmation: 'confirmation' }}
        />
        <form.AppForm>
          <form.SubmitButton size='lg' className='h-10 w-full' loadingLabel='Resetting password'>
            Reset password
          </form.SubmitButton>
        </form.AppForm>
      </FieldGroup>
    </form>
  );
}

export function ResetPasswordForm({ token, invitation }: ResetPasswordFormProps) {
  const action = useMutation(authMutations.emailAction());
  const link = emailTokenSchema.safeParse(token);
  const submit: Submit = (input) =>
    action.mutateAsync({ ...input, inviteToken: invitation?.token }).catch(() => undefined);
  const signInPath = invitation
    ? '/auth/accept-invite?token=' + encodeURIComponent(invitation.token)
    : '/auth/sign-in';
  const requestPath = invitation
    ? '/auth/reset-password?invite=' + encodeURIComponent(invitation.token)
    : '/auth/reset-password';

  if ((token !== undefined && !link.success) || hasErrorCode(action.error, 'LINK_INVALID')) {
    return (
      <div className='flex flex-col gap-6'>
        <Heading
          title='This link no longer works'
          description='It may be incomplete, expired or already used. Request a new link to continue.'
        />
        <Link href={requestPath} replace className={cn(buttonVariants({ size: 'lg' }), 'h-10')}>
          Request a new link
        </Link>
      </div>
    );
  }

  if (action.isSuccess) {
    return (
      <div className='flex flex-col gap-6'>
        <div role='status'>
          {link.success ? (
            <Heading
              title='Password reset'
              description={
                invitation
                  ? 'Sign in with your new Mindora password to accept your invitation.'
                  : 'Sign in with your new password to continue.'
              }
            />
          ) : (
            <Heading
              title='Check your email'
              description={
                invitation
                  ? 'Follow the link sent to your invited email address within one hour. You can then return to your invitation.'
                  : 'If this email belongs to an active staff account, we’ll send a link valid for one hour. No email? Check the spelling or ask a Super Admin to confirm your access.'
              }
            />
          )}
        </div>
        <Link href={signInPath} replace className={cn(buttonVariants({ size: 'lg' }), 'h-10')}>
          {invitation ? 'Return to invitation' : 'Back to sign in'}
        </Link>
        {!link.success && !invitation && (
          <Button type='button' variant='link' onClick={() => action.reset()}>
            Try another email
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-6'>
      {link.success ? (
        <Heading
          title='Choose a new password'
          description='Use a password you don’t use for other accounts.'
        />
      ) : (
        <Heading
          title='Reset password'
          description={
            invitation
              ? 'We’ll send a password reset link to the email on your invitation.'
              : 'Enter the email you use for Mindora Admin.'
          }
        />
      )}
      {action.error && (
        <Alert variant='destructive'>
          <Icons.alertCircle />
          <AlertTitle>
            {hasErrorCode(action.error, 'DELIVERY_UNAVAILABLE')
              ? 'We can’t send reset emails right now. Try again later or contact your administrator.'
              : getErrorMessage(action.error, 'Couldn’t complete your request. Try again.')}
          </AlertTitle>
        </Alert>
      )}
      {link.success ? (
        <NewPassword token={link.data} submit={submit} />
      ) : (
        <RequestLink
          invitation={invitation}
          clearError={action.isError ? action.reset : undefined}
          submit={submit}
        />
      )}
      <Link
        href={signInPath}
        className='text-muted-foreground self-center text-sm underline-offset-4 hover:underline'
      >
        {invitation ? 'Return to invitation' : 'Back to sign in'}
      </Link>
    </div>
  );
}
