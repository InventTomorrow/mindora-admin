'use client';

import { withFieldGroup } from '@/lib/form';
import { MIN_PASSWORD_LENGTH } from '../schemas/auth';

export const NewPasswordFields = withFieldGroup({
  defaultValues: { password: '', confirmation: '' },
  render: function PasswordFields({ group }) {
    return (
      <>
        <group.AppField
          name='password'
          children={(field) => (
            <field.TextField
              label='New password'
              type='password'
              autoComplete='new-password'
              placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
              className='h-10'
            />
          )}
        />
        <group.AppField
          name='confirmation'
          children={(field) => (
            <field.TextField
              label='Confirm password'
              type='password'
              autoComplete='new-password'
              placeholder='Re-enter your new password'
              className='h-10'
            />
          )}
        />
      </>
    );
  }
});
