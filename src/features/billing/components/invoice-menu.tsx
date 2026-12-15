'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { userQueries } from '@/features/users/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { invoiceMutations, invoiceQueries } from '../api/queries';
import type { Invoice } from '../api/types';
import { canDeleteInvoice, canEditInvoice } from '../utils/invoice-rules';

/** What staff do less often. Nothing shows when there is nothing left to do. */
export function InvoiceMenu({ invoice, onCancel }: { invoice: Invoice; onCancel: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isAsking, setIsAsking] = useState(false);
  const canDelete = canDeleteInvoice(invoice);
  const remove = useMutation({
    ...invoiceMutations.remove(),
    onSuccess: () => {
      toast.success(`${invoice.number} deleted`);
      router.push('/dashboard/invoices');
      // Not the invoice itself: it's still on screen and would load as missing
      void queryClient.invalidateQueries({ queryKey: [...invoiceQueries.all(), 'list'] });
      void queryClient.invalidateQueries({ queryKey: userQueries.all() });
    },
    onError: (error) => {
      setIsAsking(false);
      toast.error(getErrorMessage(error, `Couldn’t delete ${invoice.number}. Try again.`));
    }
  });

  if (invoice.status !== 'UNPAID' && !canDelete) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant='outline' size='icon' aria-label='More actions' />}
        >
          <Icons.ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' className='w-44'>
          {canEditInvoice(invoice) && (
            <DropdownMenuItem onClick={() => router.push(`/dashboard/invoices/${invoice.id}/edit`)}>
              <Icons.edit /> Edit
            </DropdownMenuItem>
          )}
          {invoice.status === 'UNPAID' && (
            <DropdownMenuItem onClick={onCancel}>
              <Icons.close /> Cancel invoice
            </DropdownMenuItem>
          )}
          {canDelete && (
            <DropdownMenuItem variant='destructive' onClick={() => setIsAsking(true)}>
              <Icons.trash /> Delete
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={isAsking}
        onOpenChange={setIsAsking}
        title={`Delete ${invoice.number}?`}
        description={`${invoice.user.name} never received it. This can’t be undone.`}
        confirmLabel='Delete invoice'
        destructive
        loading={remove.isPending || remove.isSuccess}
        onConfirm={() => remove.mutate(invoice.id)}
      />
    </>
  );
}
