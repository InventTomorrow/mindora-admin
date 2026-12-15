'use client';

import { Icons } from '@/components/icons';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle
} from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  useFieldContext,
  useFieldId,
  useFieldInvalid,
  type BaseFieldProps
} from '@/lib/form-context';
import { cn } from '@/lib/utils';

export type ChoiceCard = {
  value: string;
  label: string;
  description: string;
  icon?: keyof typeof Icons;
};

/** A radio group for choices that need a sentence each. */
export function ChoiceCardsField({
  label,
  description,
  required,
  options,
  className
}: BaseFieldProps & { options: ChoiceCard[]; className?: string }) {
  const field = useFieldContext<string>();
  const fieldId = useFieldId();
  const isInvalid = useFieldInvalid();

  return (
    <FieldSet>
      <FieldLegend variant='label'>
        {label}
        {required && ' *'}
      </FieldLegend>
      {description && <FieldDescription>{description}</FieldDescription>}
      <RadioGroup
        name={field.name}
        value={field.state.value}
        onValueChange={(value) => field.handleChange(String(value))}
        onBlur={field.handleBlur}
        aria-describedby={isInvalid ? `${fieldId}-error` : undefined}
        className={cn('gap-2', className)}
      >
        {options.map((option) => {
          const Icon = option.icon && Icons[option.icon];
          const id = `${fieldId}-${option.value}`;
          return (
            <FieldLabel key={option.value} htmlFor={id} className='hover:bg-muted/60 h-full'>
              <Field orientation='horizontal' data-invalid={isInvalid} className='h-full'>
                {Icon && <Icon aria-hidden='true' className='text-muted-foreground mt-px size-5' />}
                <FieldContent>
                  <FieldTitle>{option.label}</FieldTitle>
                  <FieldDescription id={`${id}-description`}>{option.description}</FieldDescription>
                </FieldContent>
                <RadioGroupItem
                  id={id}
                  value={option.value}
                  aria-invalid={isInvalid}
                  aria-label={option.label}
                  aria-describedby={`${id}-description`}
                />
              </Field>
            </FieldLabel>
          );
        })}
      </RadioGroup>
      {isInvalid && <FieldError id={`${fieldId}-error`} errors={field.state.meta.errors} />}
    </FieldSet>
  );
}
