import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';

export function AddBookLink() {
  return (
    <Link href='/dashboard/books/new' className={buttonVariants({ variant: 'outline' })}>
      <Icons.add /> Add by hand
    </Link>
  );
}
