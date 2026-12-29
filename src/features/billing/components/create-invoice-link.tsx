import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';

export function CreateInvoiceLink({
  userId,
  subscription = false
}: {
  userId?: string;
  subscription?: boolean;
}) {
  const query = new URLSearchParams({ create: 'true' });
  if (subscription) query.set('view', 'subscriptions');
  if (userId) query.set('user', userId);
  return (
    <Link href={`/dashboard/invoices?${query}`} className={buttonVariants()}>
      <Icons.add data-icon='inline-start' /> {subscription ? 'Add subscription' : 'Create invoice'}
    </Link>
  );
}
