'use client';

import { useEffect, useRef, useState } from 'react';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { uploadImage } from '../api/service';

export interface ImageUploadOptions {
  onChange: (url: string | null) => void;
  onBusyChange: (busy: boolean) => void;
  disabled?: boolean;
}

const types = ['image/jpeg', 'image/png', 'image/webp'];

export function useImageUpload({ onChange, onBusyChange, disabled }: ImageUploadOptions) {
  const input = useRef<HTMLInputElement>(null);
  const active = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const busy = progress !== null;

  useEffect(() => () => active.current?.abort(), []);

  async function choose(file: File) {
    if (!types.includes(file.type)) return setError('Choose a JPEG, PNG or WebP image.');
    if (!file.size || file.size > 5 * 1024 * 1024) {
      return setError('Choose a non-empty image up to 5 MB.');
    }
    const controller = new AbortController();
    active.current = controller;
    onBusyChange(true);
    setError('');
    setProgress(0);
    try {
      const url = await uploadImage(file, controller.signal, (share) =>
        setProgress(Math.floor(share * 100))
      );
      if (controller.signal.aborted) return;
      onChange(url);
    } catch (cause) {
      if (!controller.signal.aborted) {
        setError(
          hasErrorCode(cause, 'UNPROCESSABLE_INPUT') ||
            hasErrorCode(cause, 'UNSUPPORTED_MEDIA_TYPE')
            ? 'This image couldn’t be read. Try another JPEG, PNG or WebP under 25 megapixels.'
            : getErrorMessage(cause, 'Image storage is unavailable. Try again later.')
        );
      }
    } finally {
      active.current = null;
      onBusyChange(false);
      setProgress(null);
    }
  }

  return {
    progress,
    busy,
    error,
    clearError: () => setError(''),
    pick: () => input.current?.click(),
    cancel: () => active.current?.abort(),
    remove: () => {
      setError('');
      onChange(null);
    },
    inputProps: {
      ref: input,
      accept: types.join(','),
      disabled: disabled || busy,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (file) void choose(file);
      }
    }
  };
}
