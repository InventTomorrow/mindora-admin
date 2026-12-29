'use client';

import type { ComponentProps } from 'react';
import type { Icon } from '@/components/icons';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { cn } from '@/lib/utils';

type IconInputProps = ComponentProps<typeof InputGroupInput> & {
  icon: Icon;
  inputClassName?: string;
};

export function IconInput({ icon: Glyph, className, inputClassName, ...props }: IconInputProps) {
  return (
    <InputGroup className={className} data-disabled={props.disabled || undefined}>
      <InputGroupInput {...props} className={cn('h-full', inputClassName)} />
      <InputGroupAddon aria-hidden='true'>
        <Glyph />
      </InputGroupAddon>
    </InputGroup>
  );
}
