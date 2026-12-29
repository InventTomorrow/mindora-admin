import { Icons } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';
import Link from 'next/link';

export function AddBookLink() {
  return (
    <Link href='/dashboard/books/new' className={buttonVariants({ variant: 'outline' })}>
      <Icons.add /> New Book
    </Link>
  );
}
