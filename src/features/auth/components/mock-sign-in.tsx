'use client';

import { useMutation } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { getErrorMessage } from '@/lib/api-error';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, STAFF_ROLES } from '@/lib/permissions';
import { signInAs } from '../api/service';

/** Development only: one button per role, so there are no demo passwords to leak. */
export function MockSignIn({ nextPath }: { nextPath: string }) {
  const { mutate, isPending, isSuccess, variables, error } = useMutation({
    mutationFn: signInAs,
    // A full load, so nothing from an earlier session stays in memory
    onSuccess: () => window.location.assign(nextPath)
  });
  const isBusy = isPending || isSuccess;

  return (
    <div className='flex flex-col gap-3'>
      {error && (
        <Alert variant='destructive'>
          <Icons.alertCircle />
          <AlertTitle>{getErrorMessage(error, 'Couldn’t sign you in. Try again.')}</AlertTitle>
        </Alert>
      )}
      {STAFF_ROLES.map((role) => (
        <button
          key={role}
          type='button'
          disabled={isBusy}
          onClick={() => mutate(role)}
          className='hover:border-foreground/30 hover:bg-muted focus-visible:border-ring focus-visible:ring-ring/50 flex items-center gap-3 rounded-lg border p-4 text-left transition-colors outline-none focus-visible:ring-3 disabled:opacity-60'
        >
          <span className='flex-1'>
            <span className='block font-medium'>Continue as {ROLE_LABELS[role]}</span>
            <span className='text-muted-foreground block text-sm'>{ROLE_DESCRIPTIONS[role]}</span>
          </span>
          {isBusy && variables === role ? (
            <Spinner />
          ) : (
            <Icons.chevronRight className='text-muted-foreground size-4' />
          )}
        </button>
      ))}
    </div>
  );
}
