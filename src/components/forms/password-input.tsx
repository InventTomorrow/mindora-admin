'use client';

import { useCallback, useEffect, useState, type ComponentProps } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  const hide = useCallback(() => setVisible(false), []);

  // A tab switch or lost window focus can swallow the release event.
  useEffect(() => {
    if (!visible) return;
    window.addEventListener('blur', hide);
    window.addEventListener('pagehide', hide);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('blur', hide);
      window.removeEventListener('pagehide', hide);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [visible, hide]);

  return (
    <>
      <Input
        {...props}
        type={visible ? 'text' : 'password'}
        spellCheck={false}
        autoCapitalize='none'
        autoCorrect='off'
      />
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 h-full w-10 touch-none hover:bg-transparent'
        disabled={props.disabled}
        aria-label='Hold to show password'
        aria-controls={props.id}
        aria-describedby={props.id ? `${props.id}-label` : undefined}
        title='Hold to show password'
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary) return;
          // Keep the caret in the input and receive the release even outside the button.
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          setVisible(true);
        }}
        onPointerUp={hide}
        onPointerCancel={hide}
        onLostPointerCapture={hide}
        onContextMenu={(event) => event.preventDefault()}
        onBlur={hide}
        onKeyDown={(event) => {
          if (event.key !== ' ' && event.key !== 'Enter') return;
          event.preventDefault();
          if (!event.repeat) setVisible(true);
        }}
        onKeyUp={(event) => {
          if (event.key === ' ' || event.key === 'Enter') hide();
        }}
      >
        {visible ? <Icons.eyeOff aria-hidden /> : <Icons.eye aria-hidden />}
      </Button>
    </>
  );
}
