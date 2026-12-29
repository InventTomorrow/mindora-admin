'use client';

import Image from 'next/image';
import { useId, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldTitle } from '@/components/ui/field';
import { cn } from '@/lib/utils';
import { useImageUpload, type ImageUploadOptions } from '../hooks/use-image-upload';
import { ProfileImageLink } from './profile-image-link';

interface ImageUploadProps extends ImageUploadOptions {
  label: 'Book cover' | 'Category cover' | 'Card image' | 'Profile image';
  value?: string | null;
}

export function ImageUpload({ label, value, ...options }: ImageUploadProps) {
  const hint = useId();
  const [failedPreview, setFailedPreview] = useState<string>();
  const isCard = label === 'Card image';
  const hasPreview = Boolean(value && failedPreview !== value);
  const imageName = isCard ? 'image' : 'cover';
  const { busy, progress, error, inputProps, pick, cancel, remove, clearError } =
    useImageUpload(options);

  if (label === 'Profile image') {
    return (
      <Field aria-label={label} data-invalid={!!error} className='w-24 shrink-0 gap-2'>
        <FieldTitle>Profile image</FieldTitle>
        <input hidden type='file' aria-label={label} {...inputProps} />
        <div className='group/portrait bg-muted text-muted-foreground relative flex size-24 items-center justify-center overflow-hidden rounded-lg border'>
          {value && hasPreview ? (
            <Image
              unoptimized
              referrerPolicy='no-referrer'
              src={value}
              alt='Author portrait preview'
              width={96}
              height={96}
              className='size-full object-cover'
              onError={() => setFailedPreview(value)}
            />
          ) : (
            <span role='img' aria-label='Default author avatar'>
              <Icons.user aria-hidden='true' className='size-9' />
            </span>
          )}
          <div
            className={cn(
              'absolute inset-x-1 bottom-1 flex justify-center gap-1 rounded-md',
              !busy &&
                'pointer-fine:opacity-0 pointer-fine:group-hover/portrait:opacity-100 pointer-fine:group-focus-within/portrait:opacity-100'
            )}
          >
            {busy ? (
              <Button
                type='button'
                variant='outline'
                size='icon'
                aria-label='Cancel upload'
                title='Cancel upload'
                onClick={cancel}
              >
                <Icons.close aria-hidden='true' />
              </Button>
            ) : (
              <>
                <Button
                  type='button'
                  variant='outline'
                  size='icon-sm'
                  aria-label={value ? 'Replace profile image' : 'Upload profile image'}
                  title={value ? 'Replace profile image' : 'Upload profile image'}
                  aria-describedby={hint}
                  disabled={options.disabled}
                  onClick={pick}
                >
                  <Icons.upload aria-hidden='true' />
                </Button>
                <ProfileImageLink
                  value={value}
                  disabled={options.disabled}
                  onUse={(url) => {
                    setFailedPreview(undefined);
                    clearError();
                    options.onChange(url);
                  }}
                />
                {value && (
                  <Button
                    type='button'
                    variant='outline'
                    size='icon-sm'
                    aria-label='Remove profile image'
                    title='Remove profile image'
                    disabled={options.disabled}
                    onClick={remove}
                  >
                    <Icons.trash aria-hidden='true' />
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
        <FieldDescription id={hint} className='sr-only'>
          Optional. Upload a JPEG, PNG or WebP up to 5 MB, or use an image link.
        </FieldDescription>
        {busy && (
          <FieldDescription role='status'>
            {progress === 100 ? 'Checking image…' : `Uploading ${progress}%`}
          </FieldDescription>
        )}
        {error && <FieldError>{error}</FieldError>}
      </Field>
    );
  }

  return (
    <Field aria-label={label} data-invalid={!!error}>
      {!isCard && <FieldTitle>{label}</FieldTitle>}
      <div className='flex flex-wrap items-center gap-3'>
        {!isCard &&
          value &&
          (hasPreview ? (
            <Image
              unoptimized
              loading='eager'
              src={value}
              alt={label + ' preview'}
              width={72}
              height={96}
              className='bg-muted h-24 w-18 rounded-md border object-contain'
              onError={() => setFailedPreview(value)}
            />
          ) : (
            <span className='text-muted-foreground text-sm'>Preview unavailable</span>
          ))}
        <div className='flex min-w-0 flex-1 flex-col gap-2'>
          <input hidden type='file' aria-label={label} {...inputProps} />
          <div className='flex flex-wrap items-center gap-2'>
            {busy ? (
              <>
                <span role='status' className='text-muted-foreground text-sm tabular-nums'>
                  {progress === 100 ? 'Checking image…' : `Uploading ${progress}%`}
                </span>
                <Button type='button' size='sm' variant='outline' onClick={cancel}>
                  Cancel upload
                </Button>
              </>
            ) : (
              <>
                <Button
                  type='button'
                  variant='outline'
                  disabled={options.disabled}
                  aria-describedby={hint}
                  onClick={pick}
                >
                  <Icons.upload /> {value ? 'Replace' : 'Upload'} {imageName}
                </Button>
                {value && !isCard && (
                  <Button
                    type='button'
                    variant='ghost'
                    disabled={options.disabled}
                    onClick={remove}
                  >
                    <Icons.trash /> Remove {imageName}
                  </Button>
                )}
              </>
            )}
          </div>
          <FieldDescription id={hint}>JPEG, PNG or WebP up to 5 MB</FieldDescription>
        </div>
      </div>
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}
