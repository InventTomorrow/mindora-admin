'use client';

import { AnswersInput, type AnswersValue } from '@/components/forms/answers-input';
import { FieldDescription, FieldError, FieldLegend, FieldSet } from '@/components/ui/field';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';

/** A question's answers, with the correct one marked. */
export function AnswersField({
  label,
  description,
  required,
  ...limits
}: BaseFieldProps & { max: number; maxLength: number }) {
  const field = useFieldContext<AnswersValue>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();

  return (
    <FieldSet data-invalid={isInvalid} className='gap-2'>
      <FieldLegend variant='label' className='mb-2'>
        {label}
        {required && ' *'}
      </FieldLegend>
      {description && <FieldDescription>{description}</FieldDescription>}
      <AnswersInput
        value={field.state.value}
        onChange={field.handleChange}
        onBlur={field.handleBlur}
        isInvalid={isInvalid}
        {...limits}
      />
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
