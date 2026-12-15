import type { Metadata } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { getInvite } from '@/features/auth/api/data';
import { AcceptInviteForm } from '@/features/auth/components/accept-invite-form';
import { ApiError } from '@/lib/api-error';
import { ROLE_LABELS } from '@/lib/permissions';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'Set up your account',
  // The address holds the invite token, so it must not be passed on to other sites
  referrer: 'no-referrer'
};

async function findInvite(token: string) {
  if (!token) return null;
  try {
    return await getInvite(token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export default async function AcceptInvitePage({ searchParams }: PageProps<'/auth/accept-invite'>) {
  const { token } = await searchParams;
  const inviteToken = typeof token === 'string' ? token : '';
  const invite = await findInvite(inviteToken);

  if (!invite) {
    return (
      <div className='flex flex-col items-start gap-6'>
        <div className='flex flex-col gap-1.5'>
          <h1 className='text-2xl font-semibold tracking-tight'>This invite no longer works</h1>
          <p className='text-muted-foreground'>
            It has expired or was already used. Ask a Super Admin to send you a new one.
          </p>
        </div>
        <Link href='/auth/sign-in' className={cn(buttonVariants({ variant: 'outline' }))}>
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col gap-1.5'>
        <h1 className='text-2xl font-semibold tracking-tight'>Set up your account</h1>
        <p className='text-muted-foreground'>
          You’re joining as <strong className='text-foreground'>{ROLE_LABELS[invite.role]}</strong>{' '}
          with {invite.email}.
        </p>
      </div>
      <AcceptInviteForm token={inviteToken} email={invite.email} />
    </div>
  );
}
