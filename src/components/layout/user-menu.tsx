'use client';

import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { PersonAvatar } from '@/components/person-avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from '@/components/ui/sidebar';
import { signOut } from '@/features/auth/api/service';
import { useStaff } from '@/features/auth/components/staff-provider';
import { ROLE_LABELS } from '@/lib/permissions';

export function UserMenu() {
  const staff = useStaff();
  const { setOpenMobile } = useSidebar();
  const closeMobileNav = () => setOpenMobile(false);
  const signOutMutation = useMutation({
    mutationFn: signOut,
    // A full load, so nothing this person saw stays in memory
    onSuccess: () => window.location.assign('/auth/sign-in'),
    onError: () => toast.error('Couldn’t sign you out. Try again.')
  });

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size='lg' />}>
            <span className='sr-only'>Account: </span>
            <PersonAvatar name={staff.name} />
            <span className='grid flex-1 text-left leading-tight'>
              <span className='truncate text-sm font-medium'>{staff.name}</span>
              <span className='text-muted-foreground truncate text-xs'>
                {ROLE_LABELS[staff.role]}
              </span>
            </span>
            <Icons.chevronsUpDown className='text-muted-foreground ml-auto' />
          </DropdownMenuTrigger>
          <DropdownMenuContent side='top' align='start' className='min-w-56'>
            <DropdownMenuGroup>
              <DropdownMenuLabel className='truncate font-normal'>{staff.email}</DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href='/dashboard/profile' />} onClick={closeMobileNav}>
              <Icons.profile /> Your profile
            </DropdownMenuItem>
            <DropdownMenuItem
              render={<Link href='/dashboard/preferences' />}
              onClick={closeMobileNav}
            >
              <Icons.adjustments /> Your preferences
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={signOutMutation.isPending}
              onClick={() => signOutMutation.mutate()}
            >
              <Icons.logout /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
