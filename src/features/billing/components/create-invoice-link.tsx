import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';

export function CreateInvoiceLink({ userId }: { userId?: string }) {
  const query = userId ? `?user=${encodeURIComponent(userId)}` : '';
  return (
    <Link href={`/dashboard/invoices/new${query}`} className={buttonVariants()}>
      <Icons.add /> Create invoice
    </Link>
  );
}
