import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { findInvite } from '@/features/auth/api/data';
import { InviteSetupForm, InviteSignInForm } from '@/features/auth/components/accept-invite-form';
import { ROLE_LABELS } from '@/lib/permissions';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'Join the team', referrer: 'no-referrer' };

export default async function AcceptInvitePage({ searchParams }: PageProps<'/auth/accept-invite'>) {
  const { token } = await searchParams;
  const invite = await findInvite(token);

  if (!invite) {
    return (
      <div className='flex flex-col items-start gap-6'>
        <div className='flex flex-col gap-1.5'>
          <h1 className='text-2xl font-semibold tracking-tight'>This invite no longer works</h1>
          <p className='text-muted-foreground'>
            It may have expired or already been used. Sign in if you’ve joined, or ask a Super Admin
            for a new invitation.
          </p>
        </div>
        <Link href='/auth/sign-in' className={cn(buttonVariants({ variant: 'outline' }))}>
          Go to sign in
        </Link>
      </div>
    );
  }

  const { email, role, existingReader } = invite;
  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col gap-1.5'>
        <h1 className='text-2xl font-semibold tracking-tight'>
          {existingReader ? 'Sign in to join the team' : 'Set up your account'}
        </h1>
        <p className='text-muted-foreground text-pretty wrap-anywhere'>
          You’ve been invited to join Mindora Admin as a {ROLE_LABELS[role]} using{' '}
          <strong className='text-foreground font-medium'>{email}</strong>.
          {existingReader && ' Use your current Mindora password.'}
        </p>
      </div>
      {existingReader ? (
        <InviteSignInForm key={invite.token} token={invite.token} email={email} />
      ) : (
        <InviteSetupForm key={invite.token} token={invite.token} email={email} />
      )}
    </div>
  );
}
