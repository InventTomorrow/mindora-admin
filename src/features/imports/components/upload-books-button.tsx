'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { useUploads } from '../store/uploads';

export function UploadBooksButton() {
  return (
    <Button onClick={() => useUploads.setState({ isChoosing: true })}>
      <Icons.upload /> Upload books
    </Button>
  );
}
