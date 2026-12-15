'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { leavePage, useUnsavedChanges } from './store';

/** Lives in the dashboard layout and answers for whichever form is open. */
export function UnsavedChangesDialog() {
  const router = useRouter();
  const pending = useUnsavedChanges((state) => state.pending);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      const opensElsewhere =
        event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
      if (!(link instanceof HTMLAnchorElement) || opensElsewhere || link.target) return;

      const { origin, pathname, search, hash } = new URL(link.href);
      const isThisPage = pathname === window.location.pathname && search === window.location.search;
      if (origin !== window.location.origin || isThisPage) return;
      if (!useUnsavedChanges.getState().isDirty) return;

      event.preventDefault();
      event.stopPropagation();
      leavePage(() => router.push(`${pathname}${search}${hash}`));
    };
    // Capture runs before Next's own link handler
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, [router]);

  return (
    <ConfirmDialog
      open={pending !== null}
      onOpenChange={(open) => !open && useUnsavedChanges.setState({ pending: null })}
      title='Leave without saving?'
      description='Your changes on this page will be lost.'
      confirmLabel='Leave without saving'
      cancelLabel='Keep editing'
      destructive
      onConfirm={() => {
        useUnsavedChanges.setState({ isDirty: false, pending: null });
        pending?.();
      }}
    />
  );
}
