import type { ReactNode } from 'react';

/** Labels beside values, for details people read but don't edit here. Empty values say so. */
export function FactList({ facts }: { facts: [label: string, value: ReactNode][] }) {
  return (
    <dl className='divide-y'>
      {facts.map(([label, value]) => (
        <div key={label} className='grid gap-1 py-3 sm:grid-cols-[12rem_1fr]'>
          <dt className='text-muted-foreground text-sm'>{label}</dt>
          <dd className='max-w-prose min-w-0'>
            {value || <span className='text-muted-foreground'>Not set</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
