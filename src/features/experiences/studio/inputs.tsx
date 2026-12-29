'use client';

import { useId, useState, type ReactNode } from 'react';
import { AnswersInput, type AnswersValue } from '@/components/forms/answers-input';
import { TextListInput } from '@/components/forms/text-list-input';
import { ImageUpload } from '@/features/images/components/image-upload';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ANIMATIONS, IMAGE_URL, type Animation } from '../contract/card-contract';
import { NO_IMAGE, type ImageValue } from './adapter';

/** What Puck gives every input. */
export type InputProps<T> = {
  id: string;
  value: T;
  onChange: (value: T) => void;
  readOnly?: boolean;
};

export function TextInput({
  id,
  value,
  onChange,
  readOnly,
  label,
  hint,
  placeholder,
  maxLength,
  rows
}: InputProps<string> & {
  label: string;
  hint?: string;
  placeholder?: string;
  maxLength: number;
  /** Makes it a box for longer text. */
  rows?: number;
}) {
  const shared = {
    id,
    value,
    readOnly,
    placeholder,
    maxLength,
    'aria-describedby': hint && `${id}-hint`,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value)
  };
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {rows ? <Textarea rows={rows} {...shared} /> : <Input autoComplete='off' {...shared} />}
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
    </Field>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <FieldSet className='gap-2'>
      <FieldLegend variant='label' className='mb-2'>
        {label}
      </FieldLegend>
      {children}
    </FieldSet>
  );
}

export function LinesInput({
  label,
  itemLabel,
  max,
  value,
  onChange,
  readOnly
}: InputProps<string[]> & { label: string; itemLabel: string; max: number }) {
  return (
    <Group label={label}>
      <TextListInput
        value={value}
        onChange={onChange}
        readOnly={readOnly}
        itemLabel={itemLabel}
        addLabel={`Add a ${itemLabel.toLowerCase()}`}
        maxLength={300}
        maxItems={max}
      />
    </Group>
  );
}

export function CardAnswersInput({ max, ...props }: InputProps<AnswersValue> & { max: number }) {
  return (
    <Group label='Answers'>
      <FieldDescription>Mark the correct one with the circle in front of it.</FieldDescription>
      <AnswersInput {...props} max={max} maxLength={300} />
    </Group>
  );
}

type Item = { label: string; body: string };

/** The panels or steps on a card, each with a name and some text. */
export function ItemsInput({
  label,
  names,
  min,
  max,
  value: items,
  onChange,
  readOnly
}: InputProps<Item[]> & {
  label: string;
  /** "Step", numbered for each one, or a name of its own for every place. */
  names: string | string[];
  min: number;
  max: number;
}) {
  const id = useId();
  const nameOf = (index: number) =>
    typeof names === 'string' ? `${names} ${index + 1}` : names[index];
  const noun = typeof names === 'string' ? names.toLowerCase() : 'side';
  const isFull = items.length >= max;

  return (
    <Group label={label}>
      <ol className='flex flex-col gap-3'>
        {items.map((item, i) => (
          // oxlint-disable-next-line react/no-array-index-key -- plain text, every input controlled
          <li key={i} className='flex flex-col gap-2 rounded-lg border p-3'>
            <div className='flex min-h-8 items-center justify-between gap-2'>
              <span id={`${id}-${i}`} className='text-sm font-medium'>
                {nameOf(i)}
              </span>
              {!readOnly && min !== max && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  aria-label={`Remove ${nameOf(i).toLowerCase()}`}
                  aria-disabled={items.length <= min}
                  className='aria-disabled:opacity-40'
                  onClick={() => items.length > min && onChange(items.toSpliced(i, 1))}
                >
                  <Icons.trash />
                </Button>
              )}
            </div>
            <Input
              value={item.label}
              aria-label={`${nameOf(i)} title`}
              placeholder='Title'
              maxLength={160}
              readOnly={readOnly}
              autoComplete='off'
              onChange={(e) => onChange(items.with(i, { ...item, label: e.target.value }))}
            />
            <Textarea
              value={item.body}
              aria-label={`${nameOf(i)} text`}
              placeholder='Text, if it needs any'
              rows={2}
              maxLength={500}
              readOnly={readOnly}
              onChange={(e) => onChange(items.with(i, { ...item, body: e.target.value }))}
            />
          </li>
        ))}
      </ol>
      {!readOnly && min !== max && (
        <Button
          type='button'
          variant='outline'
          className='self-start'
          aria-disabled={isFull}
          onClick={() => !isFull && onChange([...items, { label: '', body: '' }])}
        >
          <Icons.add /> {isFull ? `Up to ${max}` : `Add a ${noun}`}
        </Button>
      )}
    </Group>
  );
}

const toNumber = (text: string) => {
  const number = Number(text.replace(',', '.'));
  return text.trim() && Number.isFinite(number) ? number : null;
};

/** Remembers what was typed, so "1." and "-" can be passed through on the way to a number. */
function NumberInput({
  value,
  label,
  onChange,
  readOnly
}: {
  value: number | null;
  label: string;
  onChange: (value: number | null) => void;
  readOnly?: boolean;
}) {
  const [text, setText] = useState(String(value ?? ''));
  return (
    <Input
      inputMode='decimal'
      // Undo can change the number from outside, and then the typed text no longer says it
      value={toNumber(text) === value ? text : String(value ?? '')}
      aria-label={label}
      placeholder='0'
      readOnly={readOnly}
      autoComplete='off'
      className='w-24 shrink-0 tabular-nums'
      onChange={(e) => {
        setText(e.target.value);
        onChange(toNumber(e.target.value));
      }}
    />
  );
}

type Point = { label: string; value: number | null };

export function PointsInput({
  min,
  max,
  value: points,
  onChange,
  readOnly
}: InputProps<Point[]> & { min: number; max: number }) {
  const isFull = points.length >= max;
  return (
    <Group label='Bars'>
      <ul className='flex flex-col gap-2'>
        {points.map((point, i) => (
          // oxlint-disable-next-line react/no-array-index-key -- plain text, every input controlled
          <li key={i} className='flex items-center gap-1'>
            <Input
              value={point.label}
              aria-label={`Bar ${i + 1} name`}
              placeholder='Name'
              maxLength={160}
              readOnly={readOnly}
              autoComplete='off'
              onChange={(e) => onChange(points.with(i, { ...point, label: e.target.value }))}
            />
            <NumberInput
              value={point.value}
              label={`Bar ${i + 1} number`}
              readOnly={readOnly}
              onChange={(value) => onChange(points.with(i, { ...point, value }))}
            />
            {!readOnly && (
              <Button
                type='button'
                variant='ghost'
                size='icon'
                aria-label={`Remove bar ${i + 1}`}
                aria-disabled={points.length <= min}
                className='aria-disabled:opacity-40'
                onClick={() => points.length > min && onChange(points.toSpliced(i, 1))}
              >
                <Icons.trash />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!readOnly && (
        <Button
          type='button'
          variant='outline'
          className='self-start'
          aria-disabled={isFull}
          onClick={() => !isFull && onChange([...points, { label: '', value: null }])}
        >
          <Icons.add /> {isFull ? `Up to ${max}` : 'Add a bar'}
        </Button>
      )}
    </Group>
  );
}

export function VerifiedInput({ id, value, onChange, readOnly }: InputProps<boolean>) {
  return (
    <Field orientation='horizontal'>
      <FieldContent>
        <FieldLabel htmlFor={id}>This really happened</FieldLabel>
        <FieldDescription>
          On, the card says “Verified case”. Off, it says “Hypothetical example”.
        </FieldDescription>
      </FieldContent>
      <Switch id={id} checked={value} disabled={readOnly} onCheckedChange={onChange} />
    </Field>
  );
}

export function ImageInput({ id, value: image, onChange, readOnly }: InputProps<ImageValue>) {
  const [uploading, setUploading] = useState(false);
  const url = image.url.trim();
  const isBroken = url !== '' && !IMAGE_URL.test(url);
  return (
    <Group label='Image'>
      {!readOnly && (
        <ImageUpload
          key={id}
          label='Card image'
          value={url}
          onChange={(next) => onChange({ ...image, url: next ?? '' })}
          onBusyChange={setUploading}
        />
      )}
      <Field data-invalid={isBroken}>
        <FieldLabel htmlFor={id} className='sr-only'>
          Image address
        </FieldLabel>
        <Input
          id={id}
          type='url'
          value={image.url}
          placeholder='https://'
          maxLength={2000}
          readOnly={readOnly || uploading}
          autoComplete='off'
          aria-invalid={isBroken || undefined}
          aria-describedby={`${id}-hint`}
          onChange={(e) => onChange({ ...image, url: e.target.value })}
        />
        {isBroken ? (
          <FieldError id={`${id}-hint`}>Use an HTTPS address before publishing.</FieldError>
        ) : (
          <FieldDescription id={`${id}-hint`}>
            Or paste a link. Only use images you have the rights to.
          </FieldDescription>
        )}
      </Field>
      {url && (
        <>
          <TextInput
            id={`${id}-alt`}
            label='Describe the image'
            hint='Read aloud to people who can’t see it.'
            maxLength={300}
            value={image.altText}
            readOnly={readOnly || uploading}
            onChange={(altText) => onChange({ ...image, altText })}
          />
          <Field>
            <FieldLabel htmlFor={`${id}-place`}>Where it goes</FieldLabel>
            <NativeSelect
              id={`${id}-place`}
              value={image.placement}
              disabled={readOnly || uploading}
              onChange={(e) =>
                onChange({ ...image, placement: e.target.value as ImageValue['placement'] })
              }
            >
              <NativeSelectOption value='top'>Above the text</NativeSelectOption>
              <NativeSelectOption value='bottom'>Below the text</NativeSelectOption>
            </NativeSelect>
          </Field>
          {!readOnly && (
            <Button
              type='button'
              variant='outline'
              disabled={uploading}
              className='self-start'
              onClick={() => {
                onChange(NO_IMAGE);
                document.getElementById(id)?.focus();
              }}
            >
              <Icons.trash /> Remove image
            </Button>
          )}
        </>
      )}
    </Group>
  );
}

const ANIMATION_LABELS: Record<Animation, string> = {
  none: 'Appears at once',
  fade: 'Fades in',
  rise: 'Rises into place'
};

export function AnimationInput({ id, value, onChange, readOnly }: InputProps<Animation>) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>How it arrives</FieldLabel>
      <NativeSelect
        id={id}
        value={value}
        disabled={readOnly}
        aria-describedby={`${id}-hint`}
        onChange={(e) => onChange(e.target.value as Animation)}
      >
        {ANIMATIONS.map((animation) => (
          <NativeSelectOption key={animation} value={animation}>
            {ANIMATION_LABELS[animation]}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <FieldDescription id={`${id}-hint`}>
        Plays in the app, and never for people who turned motion off.
      </FieldDescription>
    </Field>
  );
}
