'use client';

import { useEffect } from 'react';
import { create } from 'zustand';

type Leave = () => void;

type UnsavedChanges = {
  /** Some form on this page has changes that aren't saved. */
  isDirty: boolean;
  /** Waiting for the person to decide whether to leave. */
  pending: Leave | null;
};

export const useUnsavedChanges = create<UnsavedChanges>(() => ({ isDirty: false, pending: null }));

/** Runs `leave` now, or asks first when there are unsaved changes. For navigation in code. */
export function leavePage(leave: Leave) {
  if (useUnsavedChanges.getState().isDirty) useUnsavedChanges.setState({ pending: leave });
  else leave();
}

/**
 * Warns before losing edits: on closing or reloading the tab, and on following a link inside the
 * app. The browser's own Back button can't be held reliably, so it isn't covered.
 * Render it inside `form.Subscribe`, so typing re-renders only this.
 */
export function UnsavedChangesWarning({ isDirty }: { isDirty: boolean }) {
  useEffect(() => {
    useUnsavedChanges.setState({ isDirty });
    if (!isDirty) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      useUnsavedChanges.setState({ isDirty: false });
    };
  }, [isDirty]);

  return null;
}
