'use client';

import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Slider } from '@/components/ui/slider';
import { useFieldContext, useFieldId, type BaseFieldProps } from '@/lib/form-context';

export function SliderField({
  label,
  description,
  min = 0,
  max = 100,
  step = 1,
  unit
}: Omit<BaseFieldProps, 'required'> & {
  min?: number;
  max?: number;
  step?: number;
  unit?: 'degree' | 'percent';
}) {
  const field = useFieldContext<number>();
  const fieldId = useFieldId();
  const labelId = `${fieldId}-label`;
  const format = unit ? ({ style: 'unit', unit } as const) : undefined;
  const display = new Intl.NumberFormat('en', format);

  return (
    <Field>
      <FieldLabel id={labelId}>{label}</FieldLabel>
      <div className='px-1'>
        <Slider
          min={min}
          max={max}
          step={step}
          format={format}
          value={[field.state.value]}
          onValueChange={(v) => field.handleChange(Array.isArray(v) ? v[0] : v)}
          onBlur={field.handleBlur}
          aria-labelledby={labelId}
        />
        <div className='text-muted-foreground mt-1 flex justify-between text-xs tabular-nums'>
          <span>{display.format(min)}</span>
          <span className='text-foreground font-medium'>{display.format(field.state.value)}</span>
          <span>{display.format(max)}</span>
        </div>
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
    </Field>
  );
}
