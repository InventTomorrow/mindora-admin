import Link from 'next/link';
import type { ReactNode } from 'react';
import { PersonAvatar } from './person-avatar';

/** The first cell of a list of people: name, a second line, and a link to their page. */
export function PersonLink({
  href,
  name,
  detail
}: {
  href: string;
  name: string;
  detail: ReactNode;
}) {
  return (
    <Link
      href={href}
      className='group/person focus-visible:ring-ring flex items-center gap-3 rounded-sm py-1 outline-none focus-visible:ring-2 focus-visible:ring-inset'
    >
      <PersonAvatar name={name} />
      <span className='min-w-0'>
        <span className='block truncate font-medium group-hover/person:underline'>{name}</span>
        <span className='text-muted-foreground block truncate text-sm'>{detail}</span>
      </span>
    </Link>
  );
}
