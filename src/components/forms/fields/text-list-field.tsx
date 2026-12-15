'use client';

import { TextListInput, type TextListInputProps } from '@/components/forms/text-list-input';
import { FieldDescription, FieldError, FieldLegend, FieldSet } from '@/components/ui/field';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';

/** A list of short texts. No `mode='array'`: that skips renders while typing. */
export function TextListField({
  label,
  description,
  ...inputProps
}: BaseFieldProps &
  Pick<TextListInputProps, 'itemLabel' | 'addLabel' | 'placeholder' | 'maxLength' | 'maxItems'>) {
  const field = useFieldContext<string[]>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();

  return (
    <FieldSet data-invalid={isInvalid} className='gap-2'>
      <FieldLegend variant='label' className='mb-2'>
        {label}
      </FieldLegend>
      {description && <FieldDescription>{description}</FieldDescription>}
      <TextListInput
        value={field.state.value}
        onChange={field.handleChange}
        onBlur={field.handleBlur}
        isInvalid={isInvalid}
        {...inputProps}
      />
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
