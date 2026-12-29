'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getErrorMessage } from '@/lib/api-error';
import { useStaffVerification } from '@/features/auth/components/use-staff-verification';
import { formatDate } from '@/lib/format';
import { createPasswordLink } from '../api/service';

export function PasswordLinkPanel({ id, email }: { id: string; email: string }) {
  const { verify, confirmation } = useStaffVerification();
  const issue = useMutation({
    mutationFn: (sendEmail: boolean) => verify(() => createPasswordLink(id, sendEmail)),
    gcTime: 0
  });
  const link = issue.data;

  async function copyLink() {
    if (!link) return;
    if (Date.parse(link.expiresAt) <= Date.now()) {
      issue.reset();
      toast.error('The link expired. Create a new one to share.');
      return;
    }
    try {
      await navigator.clipboard.writeText(link.url);
      toast.success('Password link copied');
    } catch {
      toast.error('Select the link and copy it manually.');
    }
  }

  return (
    <section aria-label='Password setup' className='flex flex-col gap-3 rounded-lg border p-4'>
      <div className='space-y-1'>
        <h2 className='text-base font-semibold'>Password setup</h2>
        <p className='text-muted-foreground text-sm'>
          Send a password email or create a one-time link to share privately with {email}. A new
          link replaces the previous one.
        </p>
      </div>
      <div className='flex flex-wrap gap-2'>
        <Button variant='outline' disabled={issue.isPending} onClick={() => issue.mutate(false)}>
          <Icons.link data-icon='inline-start' /> {link ? 'Replace link' : 'Generate link'}
        </Button>
        <Button variant='outline' disabled={issue.isPending} onClick={() => issue.mutate(true)}>
          <Icons.mail data-icon='inline-start' /> Resend password email
        </Button>
      </div>
      {issue.isPending && (
        <p role='status' className='text-muted-foreground text-sm'>
          Creating a new link…
        </p>
      )}
      {issue.isError && (
        <p role='alert' className='text-destructive text-sm'>
          {getErrorMessage(issue.error, 'Couldn’t create a password link. Try again.')}
        </p>
      )}
      {link && (
        <div className='flex flex-col gap-2'>
          <div className='flex flex-wrap gap-2'>
            <Input
              aria-label='Password setup link'
              readOnly
              value={link.url}
              className='min-w-44 flex-1'
              onFocus={(event) => event.target.select()}
            />
            <Button variant='secondary' onClick={() => void copyLink()}>
              <Icons.copy data-icon='inline-start' /> Copy link
            </Button>
          </div>
          <p role='status' className='text-muted-foreground text-sm'>
            {link.delivery === 'SENT' && 'Password email sent. '}
            {link.delivery === 'QUEUED' && 'Password email queued. '}
            {link.delivery === 'FAILED' &&
              'Email delivery failed. You can copy the link and send it privately. '}
            Expires {formatDate(link.expiresAt, { hour: 'numeric', minute: '2-digit' })}.
          </p>
        </div>
      )}
      {confirmation}
    </section>
  );
}
