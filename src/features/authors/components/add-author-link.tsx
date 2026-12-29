'use client';

import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { AuthorSheet } from './author-sheet';

export function AddAuthorLink() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icons.add data-icon='inline-start' /> Add an author
      </Button>
      <AuthorSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
