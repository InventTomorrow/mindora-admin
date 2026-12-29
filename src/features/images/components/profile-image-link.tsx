'use client';

import Image from 'next/image';
import { useId, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { LoadingButton } from '@/components/ui/loading-button';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { imageUrlSchema } from '../schemas/image-url';

export function ProfileImageLink({
  value,
  disabled,
  onUse
}: {
  value?: string | null;
  disabled?: boolean;
  onUse: (url: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type='button'
            variant='outline'
            size='icon-sm'
            aria-label='Link profile image'
            title='Link profile image'
            disabled={disabled}
          />
        }
      >
        <Icons.link aria-hidden='true' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-[min(20rem,calc(100vw-2rem))] p-4'>
        <PopoverTitle>Link profile image</PopoverTitle>
        {open && (
          <ImageLinkForm
            initialUrl={value ?? ''}
            onCancel={() => setOpen(false)}
            onUse={(url) => {
              onUse(url);
              setOpen(false);
            }}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

function ImageLinkForm({
  initialUrl,
  onCancel,
  onUse
}: {
  initialUrl: string;
  onCancel: () => void;
  onUse: (url: string) => void;
}) {
  const id = useId();
  const [url, setUrl] = useState(initialUrl);
  const [checkingUrl, setCheckingUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  return (
    <form
      noValidate
      className='flex flex-col gap-3'
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (checkingUrl) return;
        const parsed = imageUrlSchema.safeParse(url);
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Enter a valid image link.');
          return;
        }
        setError('');
        setCheckingUrl(parsed.data);
      }}
    >
      <Field data-invalid={Boolean(error)} className='gap-1.5'>
        <FieldLabel htmlFor={id}>Image URL</FieldLabel>
        <Input
          id={id}
          type='url'
          placeholder='https://example.com/portrait.jpg'
          value={url}
          readOnly={Boolean(checkingUrl)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
          onChange={(event) => {
            setUrl(event.target.value);
            setError('');
          }}
        />
        <FieldDescription id={`${id}-hint`}>Paste a direct link to the image.</FieldDescription>
        {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      </Field>
      {checkingUrl && (
        <Image
          unoptimized
          loading='eager'
          referrerPolicy='no-referrer'
          src={checkingUrl}
          alt=''
          aria-hidden='true'
          width={1}
          height={1}
          className='sr-only'
          onLoad={() => onUse(checkingUrl)}
          onError={() => {
            setCheckingUrl(null);
            setError('This link couldn’t load an image. Check the address or upload the file.');
          }}
        />
      )}
      <div className='flex justify-end gap-2'>
        <Button type='button' variant='ghost' size='sm' onClick={onCancel}>
          Cancel
        </Button>
        <LoadingButton
          type='submit'
          size='sm'
          loading={Boolean(checkingUrl)}
          loadingLabel='Checking'
        >
          Use image
        </LoadingButton>
      </div>
    </form>
  );
}
