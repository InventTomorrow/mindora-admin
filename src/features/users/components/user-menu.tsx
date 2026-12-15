'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { invoiceQueries, subscriptionQueries } from '@/features/billing/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { userMutations, userQueries } from '../api/queries';
import type { UserDetail } from '../api/types';
import { EditUser } from './user-sheet';

type Open = 'edit' | 'password' | 'sign-out' | 'delete' | null;

export function UserMenu({ user }: { user: UserDetail }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  const onOpenChange = (isOpen: boolean) => !isOpen && close();

  const sendPassword = useMutation({
    ...userMutations.sendPasswordLink(),
    onSuccess: () => toast.success(`Password link sent to ${user.email}`),
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t send the link. Try again.')),
    onSettled: close
  });
  const signOut = useMutation({
    ...userMutations.revokeSessions(),
    onSuccess: () => toast.success(`${user.name} is signed out everywhere`),
    onError: (error) =>
      toast.error(getErrorMessage(error, `Couldn’t sign ${user.name} out. Try again.`)),
    onSettled: close
  });
  const remove = useMutation({
    ...userMutations.remove(),
    onSuccess: () => {
      toast.success(`${user.name} deleted`);
      router.push('/dashboard/users');
      // Not their own page: it's still on screen and would load as missing
      void queryClient.invalidateQueries({ queryKey: [...userQueries.all(), 'list'] });
      void queryClient.invalidateQueries({ queryKey: invoiceQueries.all() });
      void queryClient.invalidateQueries({ queryKey: subscriptionQueries.all() });
    },
    onError: (error) => {
      close();
      toast.error(getErrorMessage(error, `Couldn’t delete ${user.name}. Try again.`));
    }
  });
  const storeWarning =
    user.subscription?.biller === 'STORE' && user.subscription.status === 'ACTIVE'
      ? ' They also have to cancel in the App Store or Google Play, or they’ll keep paying.'
      : '';

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant='outline' size='icon' aria-label='More actions' />}
        >
          <Icons.ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-52'>
          <DropdownMenuItem onClick={() => setOpen('edit')}>
            <Icons.edit /> Edit
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpen('password')}>
            <Icons.lock /> Send a password link
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setOpen('sign-out')}>
            <Icons.logout /> Sign out everywhere
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant='destructive' onClick={() => setOpen('delete')}>
            <Icons.trash /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <EditUser user={user} open={open === 'edit'} onClose={close} />
      <ConfirmDialog
        open={open === 'password'}
        onOpenChange={onOpenChange}
        title={`Send ${user.name} a password link?`}
        description={`It goes to ${user.email}. Their current password works until they choose a new one.`}
        confirmLabel='Send link'
        loading={sendPassword.isPending}
        onConfirm={() => sendPassword.mutate(user.id)}
      />
      <ConfirmDialog
        open={open === 'sign-out'}
        onOpenChange={onOpenChange}
        title={`Sign ${user.name} out everywhere?`}
        description='They have to sign in again on every device. Useful when a phone is lost or an account is shared.'
        confirmLabel='Sign out everywhere'
        loading={signOut.isPending}
        onConfirm={() => signOut.mutate(user.id)}
      />
      <ConfirmDialog
        open={open === 'delete'}
        onOpenChange={onOpenChange}
        title={`Delete ${user.name}?`}
        description={`Their account, progress and ratings are removed. Their invoices stay on record.${storeWarning} This can’t be undone.`}
        confirmLabel='Delete user'
        destructive
        loading={remove.isPending || remove.isSuccess}
        onConfirm={() => remove.mutate(user.id)}
      />
    </>
  );
}
