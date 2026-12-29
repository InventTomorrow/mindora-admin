import { authorPath } from '@/lib/catalog-paths';
import Link from 'next/link';
import { Fragment } from 'react';
import type { NamedRef } from '@/lib/api-types';

export type BookPreviewDetailsProps = {
  title: string;
  authors: NamedRef[];
  subtitle?: string | null;
  description?: string | null;
  facts: Record<string, string | undefined | null>;
};

export function BookPreviewDetails({
  title,
  authors,
  subtitle,
  description,
  facts
}: BookPreviewDetailsProps) {
  return (
    <section aria-label='Live book preview' className='flex min-w-0 flex-col gap-3 wrap-anywhere'>
      <div>
        <h2 className='text-base font-semibold'>{title.trim() || 'Untitled book'}</h2>
        {subtitle && <p className='text-muted-foreground text-sm'>{subtitle}</p>}
        {authors.length > 0 && (
          <p className='text-muted-foreground text-sm'>
            {authors.map((author, index) => (
              <Fragment key={author.id}>
                {index > 0 && ', '}
                <Link className='underline underline-offset-4' href={authorPath(author)}>
                  {author.name}
                </Link>
              </Fragment>
            ))}
          </p>
        )}
      </div>
      {description && <p className='text-muted-foreground line-clamp-6 text-sm'>{description}</p>}
      <dl className='flex flex-col gap-1 text-sm'>
        {Object.entries(facts).map(
          ([label, value]) =>
            value && (
              <div key={label}>
                <dt className='text-muted-foreground inline'>
                  {label}
                  {' · '}
                </dt>
                <dd className='inline'>{value}</dd>
              </div>
            )
        )}
      </dl>
    </section>
  );
}
