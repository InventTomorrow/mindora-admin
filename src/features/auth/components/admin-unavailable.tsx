'use client';

import { Button } from '@/components/ui/button';
import { StatusPage } from '@/components/status-page';

export function AdminUnavailable() {
  return (
    <StatusPage
      code='503'
      title='The admin service is temporarily unavailable'
      description='The dashboard couldn’t connect to the API. Your session will be checked again when you retry.'
      actions={<Button onClick={() => window.location.reload()}>Try again</Button>}
    />
  );
}
