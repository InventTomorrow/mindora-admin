'use client';

import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { getErrorMessage } from '@/lib/api-error';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, USER_ROLES } from '@/lib/permissions';
import { useMutation } from '@tanstack/react-query';
import { signInAs } from '../api/service';
import { DashboardRedirect } from './dashboard-redirect';

/** Development only: one button per role, so there are no demo passwords to leak. */
export function MockSignIn({ nextPath }: { nextPath: string }) {
  const { mutate, isPending, isSuccess, variables, error } = useMutation({
    mutationFn: signInAs
  });
  if (isSuccess) return <DashboardRedirect destination={nextPath} />;

  return (
    <div className='flex flex-col gap-3'>
      {error && (
        <Alert variant='destructive'>
          <Icons.alertCircle />
          <AlertTitle>{getErrorMessage(error, 'Couldn’t sign you in. Try again.')}</AlertTitle>
        </Alert>
      )}
      {USER_ROLES.map((role) => (
        <button
          key={role}
          type='button'
          disabled={isPending}
          onClick={() => mutate(role)}
          className='hover:border-foreground/30 hover:bg-muted focus-visible:border-ring focus-visible:ring-ring/50 flex items-center gap-3 rounded-lg border p-4 text-left transition-colors outline-none focus-visible:ring-3 disabled:opacity-60'
        >
          <span className='flex-1'>
            <span className='block font-medium'>Continue as {ROLE_LABELS[role]}</span>
            <span className='text-muted-foreground block text-sm'>{ROLE_DESCRIPTIONS[role]}</span>
          </span>
          {isPending && variables === role ? (
            <Spinner />
          ) : (
            <Icons.chevronRight className='text-muted-foreground size-4' />
          )}
        </button>
      ))}
    </div>
  );
}
