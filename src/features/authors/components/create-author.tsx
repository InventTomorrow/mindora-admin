'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AuthorForm } from './author-form';

export function CreateAuthor() {
  const router = useRouter();
  return (
    <AuthorForm
      warnBeforeLeaving
      onSaved={(author) => router.push(`/dashboard/authors/${author.id}`)}
      cancel={
        <Link href='/dashboard/authors' className={cn(buttonVariants({ variant: 'outline' }))}>
          Cancel
        </Link>
      }
    />
  );
}
