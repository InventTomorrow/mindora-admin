import { getUserForShell } from '@/features/auth/api/data';
import { AdminUnavailable } from '@/features/auth/components/admin-unavailable';
import { MockSignIn } from '@/features/auth/components/mock-sign-in';
import { SignInForm } from '@/features/auth/components/sign-in-form';
import { toNextPath } from '@/features/auth/utils/next-path';
import { getApiMode } from '@/lib/server/backend';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/auth/sign-in'>) {
  const nextPath = toNextPath((await searchParams).next);
  const { user, unavailable } = await getUserForShell();
  if (unavailable) return <AdminUnavailable />;
  if (user) redirect(nextPath);

  const isMock = getApiMode() === 'mock';
  return (
    <div className='flex flex-col gap-6'>
      <div className='flex flex-col gap-1.5'>
        <h1 className='text-2xl font-semibold tracking-tight'>Sign in</h1>
        <p className='text-muted-foreground'>
          {isMock
            ? 'This copy runs on sample data. Choose a role to see what that person can do.'
            : 'Use your staff email and password. Readers sign in through the Mindora app.'}
        </p>
      </div>
      {isMock ? <MockSignIn nextPath={nextPath} /> : <SignInForm nextPath={nextPath} />}
    </div>
  );
}
