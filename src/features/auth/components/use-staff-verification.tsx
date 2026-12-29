'use client';

import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { confirmStaff } from '../api/service';

/** Suspends the requested write until the server confirms a fresh authenticator code. */
export function useStaffVerification() {
  const [pending, setPending] = useState<{ approve: () => void; cancel: () => void } | null>(null);
  const [code, setCode] = useState('');
  const verification = useMutation({
    mutationFn: confirmStaff,
    gcTime: 0,
    onSuccess: () => {
      pending?.approve();
      setPending(null);
      setCode('');
    }
  });

  async function verify<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (!hasErrorCode(error, 'STAFF_MFA_REQUIRED')) throw error;
      verification.reset();
      await new Promise<void>((approve, reject) => {
        setPending({ approve, cancel: () => reject(new Error('Verification cancelled')) });
      });
      return write();
    }
  }

  const confirmation = (
    <Dialog
      open={!!pending}
      onOpenChange={(open) => {
        if (!open && !verification.isPending) {
          pending?.cancel();
          setPending(null);
          setCode('');
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm with your authenticator</DialogTitle>
          <DialogDescription>Enter a fresh code to complete this action.</DialogDescription>
        </DialogHeader>
        <form
          className='flex flex-col gap-4'
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (/^\d{6}$/.test(code)) verification.mutate(code);
          }}
        >
          <Field>
            <FieldLabel htmlFor='staff-confirm-code'>Authenticator code</FieldLabel>
            <Input
              id='staff-confirm-code'
              inputMode='numeric'
              autoComplete='one-time-code'
              value={code}
              onChange={(event) => setCode(event.target.value)}
              maxLength={6}
            />
          </Field>
          {verification.error && (
            <p role='alert' className='text-destructive text-sm'>
              {getErrorMessage(verification.error, 'Couldn’t verify that code.')}
            </p>
          )}
          <DialogFooter>
            <Button type='submit' disabled={verification.isPending || !/^\d{6}$/.test(code)}>
              Confirm
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
  return { verify, confirmation };
}
