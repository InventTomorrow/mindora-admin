import Link from 'next/link';
import { Icons } from '@/components/icons';
import { buttonVariants } from '@/components/ui/button';

export function AddAuthorLink() {
  return (
    <Link href='/dashboard/authors/new' className={buttonVariants()}>
      <Icons.add /> Add an author
    </Link>
  );
}
