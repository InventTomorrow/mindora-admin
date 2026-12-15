'use client';

import { Icons } from '@/components/icons';
import { FieldLegend, FieldSet } from '@/components/ui/field';
import { useFieldContext } from '@/lib/form-context';
import { CATEGORY_ICONS } from '../constants/options';

/** Native radio buttons under the icons, so arrow keys and screen readers work as usual. */
export function IconField() {
  const field = useFieldContext<string>();
  return (
    <FieldSet>
      <FieldLegend variant='label'>Icon</FieldLegend>
      <div className='flex flex-wrap gap-2'>
        {CATEGORY_ICONS.map(({ value, label }) => {
          const Icon = Icons[value];
          return (
            <label
              key={value}
              title={label}
              className='hover:bg-muted has-checked:border-foreground has-checked:bg-muted has-focus-visible:ring-ring flex size-11 cursor-pointer items-center justify-center rounded-lg border has-focus-visible:ring-2'
            >
              <input
                type='radio'
                name={field.name}
                value={value}
                checked={field.state.value === value}
                onChange={() => field.handleChange(value)}
                className='sr-only'
              />
              <Icon aria-hidden='true' className='size-5' />
              <span className='sr-only'>{label}</span>
            </label>
          );
        })}
      </div>
    </FieldSet>
  );
}
