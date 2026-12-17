'use client';

import * as React from 'react';
import { PasswordInput } from '@/components/forms/password-input';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';
import { cn } from '@/lib/utils';

/**
 * Text-style input (text, email, password, tel, url, time, number).
 * For `type='number'` the value converts at the edge: clearing writes
 * `undefined` so a required `z.number({ error: '…' })` reports a human
 * message instead of a type error.
 */
export function TextField({
  label,
  description,
  required,
  ...inputProps
}: BaseFieldProps & Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'onBlur'>) {
  const field = useFieldContext<string | number | undefined>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();
  const isValidating = field.state.meta.isValidating;
  const isPassword = inputProps.type === 'password';
  const Control = isPassword ? PasswordInput : Input;

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={fieldId} id={isPassword ? `${fieldId}-label` : undefined}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <div className='relative'>
        <Control
          id={fieldId}
          name={field.name}
          value={field.state.value ?? ''}
          onBlur={field.handleBlur}
          onChange={(e) =>
            field.handleChange(
              inputProps.type === 'number'
                ? e.target.value === ''
                  ? undefined
                  : Number(e.target.value)
                : e.target.value
            )
          }
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
          {...inputProps}
          className={cn(
            inputProps.className,
            isPassword && '[&::-ms-reveal]:hidden',
            isPassword && (isValidating ? 'pr-16' : 'pr-11')
          )}
        />
        {isValidating && (
          <Spinner
            className={cn(
              'absolute top-1/2 size-4 -translate-y-1/2',
              isPassword ? 'right-11' : 'right-3'
            )}
          />
        )}
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
