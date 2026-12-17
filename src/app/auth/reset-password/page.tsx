import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { findInvite } from '@/features/auth/api/data';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';

export const metadata: Metadata = { title: 'Reset password', referrer: 'no-referrer' };

export default async function ResetPasswordPage({
  searchParams
}: PageProps<'/auth/reset-password'>) {
  const { token, invite } = await searchParams;
  const invitation = invite === undefined ? null : await findInvite(invite);
  if (invite !== undefined && !invitation?.existingReader) {
    redirect('/auth/accept-invite?token=' + encodeURIComponent(invitation?.token ?? ''));
  }
  return (
    <ResetPasswordForm
      key={JSON.stringify([token, invite])}
      token={token}
      invitation={invitation}
    />
  );
}
