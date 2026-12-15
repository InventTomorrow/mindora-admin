'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { LoadingButton } from '@/components/ui/loading-button';
import { getErrorMessage } from '@/lib/api-error';
import { invoiceMutations } from '../api/queries';
import type { Invoice } from '../api/types';

export function DownloadInvoice({
  invoice,
  compact = false
}: {
  invoice: Pick<Invoice, 'id' | 'number'>;
  /** Only the icon, for a table row. */
  compact?: boolean;
}) {
  const { mutate, isPending } = useMutation({
    ...invoiceMutations.download(),
    onSuccess: () => toast.success(`${invoice.number} downloaded`),
    onError: (error) =>
      toast.error(getErrorMessage(error, `Couldn’t download ${invoice.number}. Try again.`))
  });

  return (
    <LoadingButton
      variant={compact ? 'ghost' : 'outline'}
      size={compact ? 'icon' : 'default'}
      loading={isPending}
      loadingLabel='Preparing the PDF'
      aria-label={compact ? `Download ${invoice.number}` : undefined}
      onClick={() => mutate(invoice)}
    >
      <Icons.download />
      {!compact && 'Download PDF'}
    </LoadingButton>
  );
}
