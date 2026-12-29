'use client';

import type { Icon } from '@/components/icons';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';

export function SelectField({
  label,
  description,
  required,
  placeholder = 'Select',
  options,
  icon: Icon
}: BaseFieldProps & {
  placeholder?: string;
  icon?: Icon;
  options: { value: string; label: string; disabled?: boolean }[];
}) {
  const field = useFieldContext<string>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={fieldId}>
        {label}
        {required && ' *'}
      </FieldLabel>
      {/* `items` lets the trigger show the label for a preset value before the popup has
          ever opened (Base UI only learns labels from mounted items otherwise) */}
      <Select
        items={options}
        name={field.name}
        value={field.state.value}
        onValueChange={(value) => field.handleChange(value ?? '')}
      >
        <SelectTrigger
          id={fieldId}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
        >
          {Icon && <Icon aria-hidden className='text-muted-foreground' />}
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {description && <FieldDescription>{description}</FieldDescription>}
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </Field>
  );
}
