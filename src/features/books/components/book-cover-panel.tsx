'use client';

import Image from 'next/image';
import { useId, useState, type ReactNode } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/field';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useImageUpload, type ImageUploadOptions } from '@/features/images/hooks/use-image-upload';
import type { Book } from '../api/types';
import { BookCover } from './book-cover';

interface BookCoverPanelProps {
  book: Book;
  value?: string | null;
  editor?: ImageUploadOptions;
}

export function BookCoverPanel({ book, value, editor }: BookCoverPanelProps) {
  const [broken, setBroken] = useState<string>();
  const image = value && broken !== value ? value : null;
  const view = image && (
    <Dialog>
      <DialogTrigger
        render={<Button type='button' variant='secondary' size='icon-lg' className='size-10' />}
        aria-label='View cover'
        title='View cover'
      >
        <Icons.eye />
      </DialogTrigger>
      <DialogContent className='sm:max-w-xl'>
        <DialogTitle className='truncate pr-8'>Cover of {book.title}</DialogTitle>
        <div className='relative h-[min(75dvh,48rem)]'>
          <Image
            src={image}
            alt={`Cover of ${book.title}`}
            fill
            unoptimized
            className='object-contain'
          />
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <div role='group' aria-label='Book cover' className='group/cover relative'>
      {image ? (
        <div className='bg-muted relative aspect-[2/3] overflow-hidden rounded-md'>
          <Image
            src={image}
            alt='Book cover preview'
            fill
            unoptimized
            loading='eager'
            className='object-contain pt-12 lg:pointer-fine:pt-0'
            onError={() => setBroken(image)}
          />
        </div>
      ) : (
        <BookCover
          title={book.title}
          authors={book.authors}
          coverUrl={null}
          className={editor ? 'pt-11' : ''}
        />
      )}
      {editor ? (
        <CoverControls editor={editor} hasImage={!!value}>
          {view}
        </CoverControls>
      ) : (
        image && <CoverToolbar>{view}</CoverToolbar>
      )}
      {value && broken === value && <FieldError className='mt-2'>Preview unavailable</FieldError>}
    </div>
  );
}

function CoverToolbar({ children }: { children: ReactNode }) {
  return (
    <div
      role='group'
      aria-label='Cover actions'
      className='absolute inset-x-0 top-2 flex justify-center gap-1.5 motion-safe:transition-opacity lg:pointer-fine:opacity-0 lg:pointer-fine:group-focus-within/cover:opacity-100 lg:pointer-fine:group-hover/cover:opacity-100'
    >
      {children}
    </div>
  );
}

function CoverControls({
  editor,
  hasImage,
  children
}: {
  editor: ImageUploadOptions;
  hasImage: boolean;
  children: ReactNode;
}) {
  const { inputProps, busy, progress, error, pick, cancel, remove } = useImageUpload(editor);
  const hint = useId();
  return (
    <>
      <input hidden type='file' aria-label='Book cover' {...inputProps} />
      <span id={hint} className='sr-only'>
        JPEG, PNG or WebP up to 5 MB
      </span>
      {busy ? (
        <div className='bg-background text-foreground absolute inset-x-2 top-2 flex flex-wrap items-center justify-center gap-1 rounded-lg p-1 text-sm'>
          <span role='status' className='tabular-nums'>
            {progress === 100 ? 'Checking…' : `Uploading ${progress}%`}
          </span>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            aria-label='Cancel upload'
            onClick={cancel}
          >
            <Icons.close />
          </Button>
        </div>
      ) : (
        <CoverToolbar>
          {children}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type='button'
                  variant='secondary'
                  size={hasImage ? 'icon-lg' : 'lg'}
                  className={hasImage ? 'size-10' : 'h-10'}
                  aria-label={hasImage ? 'Change cover' : 'Upload cover'}
                  aria-describedby={hint}
                  disabled={editor.disabled}
                  onClick={pick}
                />
              }
            >
              {hasImage ? (
                <Icons.edit />
              ) : (
                <>
                  <Icons.upload /> Upload cover
                </>
              )}
            </TooltipTrigger>
            <TooltipContent>
              {hasImage ? 'Change cover · ' : ''}JPEG, PNG or WebP up to 5 MB
            </TooltipContent>
          </Tooltip>
          {hasImage && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type='button'
                    variant='secondary'
                    size='icon-lg'
                    className='text-destructive size-10'
                    aria-label='Remove cover'
                    disabled={editor.disabled}
                    onClick={remove}
                  />
                }
              >
                <Icons.trash />
              </TooltipTrigger>
              <TooltipContent>Remove cover</TooltipContent>
            </Tooltip>
          )}
        </CoverToolbar>
      )}
      {error && <FieldError className='mt-2'>{error}</FieldError>}
    </>
  );
}
