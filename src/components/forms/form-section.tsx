import type { ReactNode } from 'react';
import { FieldGroup } from '@/components/ui/field';

/** A titled part of a long form, divided from the one above it. */
export function FormSection({
  title,
  description,
  children
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className='flex flex-col gap-4 not-first:border-t not-first:pt-8'>
      <div className='flex flex-col gap-1'>
        <h2 className='text-base font-semibold'>{title}</h2>
        {description && <p className='text-muted-foreground text-sm'>{description}</p>}
      </div>
      <FieldGroup>{children}</FieldGroup>
    </section>
  );
}
