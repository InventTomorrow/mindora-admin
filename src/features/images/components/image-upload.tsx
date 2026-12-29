'use client';

import Image from 'next/image';
import { useId, useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldTitle } from '@/components/ui/field';
import { useImageUpload, type ImageUploadOptions } from '../hooks/use-image-upload';

interface ImageUploadProps extends ImageUploadOptions {
  label: 'Book cover' | 'Category cover' | 'Card image';
  value?: string | null;
}

export function ImageUpload({ label, value, ...options }: ImageUploadProps) {
  const hint = useId();
  const [failedPreview, setFailedPreview] = useState<string>();
  const isCard = label === 'Card image';
  const { busy, progress, error, inputProps, pick, cancel, remove } = useImageUpload(options);

  return (
    <Field aria-label={label} data-invalid={!!error}>
      {!isCard && <FieldTitle>{label}</FieldTitle>}
      <div className='flex flex-wrap items-center gap-3'>
        {!isCard &&
          value &&
          (failedPreview === value ? (
            <span className='text-muted-foreground text-sm'>Preview unavailable</span>
          ) : (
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
                  <Icons.upload /> {value ? 'Replace' : 'Upload'} {isCard ? 'image' : 'cover'}
                </Button>
                {value && !isCard && (
                  <Button
                    type='button'
                    variant='ghost'
                    disabled={options.disabled}
                    onClick={remove}
                  >
                    <Icons.trash /> Remove cover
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
