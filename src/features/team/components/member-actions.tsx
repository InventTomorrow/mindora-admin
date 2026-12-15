'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useStaff } from '@/features/auth/components/staff-provider';
import { getErrorMessage } from '@/lib/api-error';
import { teamMutations, teamQueries } from '../api/queries';
import type { TeamMember } from '../api/types';
import { ChangeRoleDialog } from './change-role-dialog';

type OpenDialog = 'role' | 'deactivate' | 'signOut' | null;

async function copyInvite(path: string) {
  try {
    await navigator.clipboard.writeText(new URL(path, window.location.origin).href);
    toast.success('Invite link copied');
  } catch {
    toast.error('Your browser blocked copying the link');
  }
}

export function MemberActions({ member }: { member: TeamMember }) {
  const me = useStaff();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<OpenDialog>(null);
  const name = member.name ?? member.email;
  const isInvited = member.status === 'INVITED';
  const close = (open: boolean) => !open && setDialog(null);

  const settle = {
    onError: (error: Error) =>
      toast.error(getErrorMessage(error, `Couldn’t change ${name}’s access. Try again.`)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: teamQueries.all() })
  };
  const update = useMutation({
    ...teamMutations.update(),
    ...settle,
    onSuccess: (_member, { change }) => {
      setDialog(null);
      if (change.status === 'ACTIVE') toast.success(`${name} can sign in again`);
      else toast.success(isInvited ? 'Invite cancelled' : `${name} deactivated`);
    }
  });
  const signOut = useMutation({
    ...teamMutations.signOut(),
    ...settle,
    onSuccess: () => {
      setDialog(null);
      toast.success(`${name} signed out everywhere`);
    }
  });

  if (member.id === me.id) return <Badge variant='secondary'>You</Badge>;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant='ghost' size='icon' aria-label={`Actions for ${name}`} />}
        >
          <Icons.ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-52'>
          {member.previewInvitePath && (
            <DropdownMenuItem onClick={() => void copyInvite(member.previewInvitePath!)}>
              <Icons.copy /> Copy invite link
            </DropdownMenuItem>
          )}
          {member.status !== 'DEACTIVATED' && (
            <DropdownMenuItem onClick={() => setDialog('role')}>
              <Icons.userPen /> Change role
            </DropdownMenuItem>
          )}
          {member.status === 'ACTIVE' && (
            <DropdownMenuItem
              disabled={member.activeSessions === 0}
              onClick={() => setDialog('signOut')}
            >
              <Icons.logout /> Sign out everywhere
            </DropdownMenuItem>
          )}
          {member.status !== 'DEACTIVATED' && <DropdownMenuSeparator />}
          {member.status === 'DEACTIVATED' ? (
            <DropdownMenuItem
              onClick={() => update.mutate({ id: member.id, change: { status: 'ACTIVE' } })}
            >
              <Icons.restore /> Reactivate
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem variant='destructive' onClick={() => setDialog('deactivate')}>
              <Icons.circleX />
              {isInvited ? 'Cancel invite' : 'Deactivate'}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <ChangeRoleDialog
        key={`${member.role}-${dialog === 'role'}`}
        member={member}
        open={dialog === 'role'}
        onOpenChange={close}
      />
      <ConfirmDialog
        open={dialog === 'deactivate'}
        onOpenChange={close}
        title={isInvited ? 'Cancel this invite?' : `Deactivate ${name}?`}
        description={
          isInvited
            ? `The link sent to ${member.email} will stop working.`
            : 'They’ll be signed out now and can’t sign in again until you reactivate them. Their work stays.'
        }
        confirmLabel={isInvited ? 'Cancel invite' : 'Deactivate'}
        cancelLabel={isInvited ? 'Keep invite' : 'Cancel'}
        destructive
        loading={update.isPending}
        onConfirm={() => update.mutate({ id: member.id, change: { status: 'DEACTIVATED' } })}
      />
      <ConfirmDialog
        open={dialog === 'signOut'}
        onOpenChange={close}
        title={`Sign ${name} out everywhere?`}
        description='This ends every session they have open. They can sign in again straight away.'
        confirmLabel='Sign out everywhere'
        loading={signOut.isPending}
        onConfirm={() => signOut.mutate(member.id)}
      />
    </>
  );
}
