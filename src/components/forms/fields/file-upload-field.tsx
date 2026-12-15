'use client';

import { FileUploader } from '@/components/file-uploader';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';

export function FileUploadField({
  label,
  description,
  required,
  maxSize = 5 * 1024 * 1024,
  maxFiles = 1
}: BaseFieldProps & {
  maxSize?: number;
  maxFiles?: number;
}) {
  const field = useFieldContext<File[] | undefined>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={fieldId}>
        {label}
        {required && ' *'}
      </FieldLabel>
      <FileUploader
        value={field.state.value}
        onValueChange={(files) =>
          field.handleChange(typeof files === 'function' ? files(field.state.value ?? []) : files)
        }
        maxSize={maxSize}
        maxFiles={maxFiles}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
