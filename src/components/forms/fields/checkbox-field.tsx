'use client';

import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel
} from '@/components/ui/field';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';

/** Single boolean checkbox (terms, consent, …). */
export function CheckboxField({ label, description, required }: BaseFieldProps) {
  const field = useFieldContext<boolean>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();

  return (
    <Field orientation='horizontal' data-invalid={isInvalid}>
      <Checkbox
        id={fieldId}
        name={field.name}
        checked={field.state.value}
        onCheckedChange={(checked) => field.handleChange(checked === true)}
        aria-invalid={isInvalid}
        aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
      />
      <FieldContent>
        <FieldLabel htmlFor={fieldId} className='font-normal'>
          {label}
          {required && ' *'}
        </FieldLabel>
        {description && <FieldDescription>{description}</FieldDescription>}
        {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
      </FieldContent>
    </Field>
  );
}
