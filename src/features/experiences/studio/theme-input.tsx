'use client';

import { useId, useState } from 'react';
import { Icons } from '@/components/icons';
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import { CARD_PALETTES } from '../constants/palettes';
import type { CardTheme } from '../contract/card-draft';
import { getThemeProblems } from '../utils/release';
import type { InputProps } from './inputs';

const COLORS = [
  ['background', 'Background'],
  ['foreground', 'Text'],
  ['accent', 'Accent'],
  ['accentForeground', 'Text on accent']
] as const;

const percent = (value: number) => `${Math.round(value * 100)}%`;
const points = (value: number) => `${value} pt`;

const SIZES = [
  { key: 'typeScale', label: 'Text size', min: 0.85, max: 1.25, step: 0.05, format: percent },
  { key: 'spacing', label: 'Space between things', min: 8, max: 24, step: 1, format: points },
  { key: 'radius', label: 'Round corners', min: 0, max: 32, step: 1, format: points }
] as const;

/** The look every card shares: a ready palette first, then each colour and size. */
export function ThemeInput({ value: theme, onChange }: InputProps<CardTheme>) {
  const id = useId();
  const problems = getThemeProblems(theme);

  return (
    <div className='flex flex-col gap-6'>
      <FieldSet className='gap-2'>
        <FieldLegend variant='label' className='mb-2'>
          Palette
        </FieldLegend>
        <div className='grid grid-cols-2 gap-2'>
          {CARD_PALETTES.map((palette) => {
            const isChosen = COLORS.every(
              ([key]) => palette.theme[key].toLowerCase() === theme[key].toLowerCase()
            );
            return (
              <label
                key={palette.id}
                className={cn(
                  'has-focus-visible:ring-ring relative flex cursor-pointer flex-col gap-1.5 rounded-lg border p-1.5 has-focus-visible:ring-2',
                  isChosen && 'border-foreground'
                )}
              >
                <input
                  type='radio'
                  name={`${id}-palette`}
                  checked={isChosen}
                  className='absolute inset-0 cursor-pointer opacity-0'
                  // Sizes stay as they are: they suit the words, whatever the colours
                  onChange={() =>
                    onChange({
                      ...theme,
                      ...Object.fromEntries(COLORS.map(([key]) => [key, palette.theme[key]]))
                    })
                  }
                />
                <span
                  aria-hidden
                  className='flex h-11 items-end justify-between rounded p-1.5'
                  style={{ backgroundColor: palette.theme.background }}
                >
                  <span
                    className='text-lg leading-none font-bold'
                    style={{ color: palette.theme.foreground }}
                  >
                    Aa
                  </span>
                  <span
                    className='size-4 rounded-full'
                    style={{ backgroundColor: palette.theme.accent }}
                  />
                </span>
                <span className='flex items-center justify-between gap-1 px-0.5 text-sm'>
                  {palette.name}
                  {isChosen && <Icons.check aria-hidden className='size-4 shrink-0' />}
                </span>
              </label>
            );
          })}
        </div>
      </FieldSet>

      <FieldSet className='gap-2'>
        <FieldLegend variant='label' className='mb-2'>
          Colours
        </FieldLegend>
        {COLORS.map(([key, label]) => (
          <ColorInput
            key={key}
            label={label}
            value={theme[key]}
            onChange={(color) => onChange({ ...theme, [key]: color })}
          />
        ))}
        {/* Always there, so a new problem is read out */}
        <div role='status'>
          {problems.length > 0 && <FieldError>{problems.join('. ')}.</FieldError>}
        </div>
      </FieldSet>

      {SIZES.map(({ key, label, format, ...range }) => (
        <Field key={key}>
          <div className='flex items-baseline justify-between gap-2'>
            <FieldLabel id={`${id}-${key}`}>{label}</FieldLabel>
            <span className='text-muted-foreground text-sm tabular-nums'>{format(theme[key])}</span>
          </div>
          <Slider
            {...range}
            value={[theme[key]]}
            aria-labelledby={`${id}-${key}`}
            onValueChange={(next) =>
              // Steps of 0.05 add up to 1.0000000000000002
              onChange({ ...theme, [key]: Number([next].flat()[0].toFixed(2)) })
            }
          />
        </Field>
      ))}
    </div>
  );
}

const HEX = /^#[0-9a-f]{6}$/i;

/** The browser's colour picker, with the code beside it. Only whole codes go through. */
function ColorInput({
  label,
  value,
  onChange
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <div className='flex items-center gap-2'>
      <input
        type='color'
        value={value}
        aria-label={`Pick a colour for ${label.toLowerCase()}`}
        className='focus-visible:ring-ring h-8 w-10 shrink-0 cursor-pointer rounded-md border p-0.5 outline-none focus-visible:ring-2'
        onChange={(e) => onChange(e.target.value.toUpperCase())}
      />
      <label htmlFor={id} className='flex-1 text-sm'>
        {label}
      </label>
      <Input
        id={id}
        value={typed ?? value}
        maxLength={7}
        spellCheck={false}
        autoComplete='off'
        aria-invalid={(typed !== null && !HEX.test(typed)) || undefined}
        className='w-24 uppercase tabular-nums'
        onFocus={() => setTyped(value)}
        // An unfinished code goes back to the last whole one
        onBlur={() => setTyped(null)}
        onChange={(e) => {
          setTyped(e.target.value);
          if (HEX.test(e.target.value)) onChange(e.target.value.toUpperCase());
        }}
      />
    </div>
  );
}
