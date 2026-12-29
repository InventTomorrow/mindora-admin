'use client';

import { useQueries, useQuery } from '@tanstack/react-query';
import { parseAsBoolean, parseAsString, useQueryStates } from 'nuqs';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { leavePage } from '@/components/unsaved-changes/store';
import { accountQueries } from '@/features/account/api/queries';
import { settingsQueries } from '@/features/settings/api/queries';
import { userQueries } from '@/features/users/api/queries';
import { planQueries } from '../api/queries';
import { InvoiceForm } from './invoice-form';

export function InvoiceSheet({ subscriptions }: { subscriptions: boolean }) {
  const [{ create, user }, setSheet] = useQueryStates({
    create: parseAsBoolean,
    user: parseAsString
  });
  const [openedFromButton, setOpenedFromButton] = useState(false);
  const close = () => {
    setOpenedFromButton(false);
    if (create || user) void setSheet({ create: null, user: null });
  };

  return (
    <Sheet
      open={openedFromButton || create === true}
      onOpenChange={(open) => {
        if (open) setOpenedFromButton(true);
        else leavePage(close);
      }}
    >
      <SheetTrigger render={<Button />}>
        <Icons.add data-icon='inline-start' />
        {subscriptions ? 'Add subscription' : 'Create invoice'}
      </SheetTrigger>
      <SheetContent
        side='bottom'
        className='gap-0 data-[side=bottom]:h-[calc(100dvh-1rem)] rounded-t-xl motion-safe:duration-300 motion-reduce:transition-none data-[side=bottom]:data-starting-style:translate-y-full data-[side=bottom]:data-ending-style:translate-y-full'
      >
        <SheetHeader className='shrink-0 border-b px-4 pr-14 sm:px-6 sm:pr-14'>
          <div className='mx-auto flex w-full max-w-4xl flex-col gap-1'>
            <SheetTitle>{subscriptions ? 'Add subscription' : 'Create invoice'}</SheetTitle>
            <SheetDescription>
              {subscriptions
                ? 'Choose a plan and mark the invoice as paid to activate access for the invoiced period.'
                : 'Bill a user for a plan, one-time items, or both.'}
            </SheetDescription>
          </div>
        </SheetHeader>
        <InvoiceSheetForm userId={user} onClose={close} />
      </SheetContent>
    </Sheet>
  );
}

function InvoiceSheetForm({ userId, onClose }: { userId: string | null; onClose: () => void }) {
  const queries = useQueries({
    queries: [planQueries.list(), accountQueries.preferences(), settingsQueries.current()]
  });
  const user = useQuery({ ...userQueries.detail(userId ?? ''), enabled: !!userId });
  const failed = [...queries, ...(userId ? [user] : [])].filter(
    (query) => query.isError && !query.data
  );
  if (failed.length) {
    return (
      <div className='mx-auto flex w-full max-w-4xl flex-col items-start gap-4 px-4 py-6 sm:px-6'>
        <Alert variant='destructive'>
          <AlertDescription>
            Couldn’t load everything needed to create the invoice.
          </AlertDescription>
        </Alert>
        <Button
          variant='outline'
          onClick={() => void Promise.all(failed.map((query) => query.refetch()))}
        >
          Retry
        </Button>
      </div>
    );
  }
  if (queries.some((query) => !query.data) || (userId && !user.data)) {
    return (
      <div role='status' className='mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 sm:px-6'>
        <span className='sr-only'>Loading invoice form</span>
        <Skeleton className='h-8 w-1/2' />
        <Skeleton className='h-24 w-full' />
        <Skeleton className='h-24 w-full' />
      </div>
    );
  }
  return (
    <InvoiceForm
      key={userId ?? 'new'}
      user={userId ? (user.data ?? null) : null}
      onClose={onClose}
    />
  );
}
