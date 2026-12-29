'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icons } from '@/components/icons';
import { Button, buttonVariants } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { bookQueries } from '@/features/books/api/queries';
import { getErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { importMutations, importQueries } from '../api/queries';
import { useImportSync } from '../hooks/use-import-sync';
import { cancelUpload, retryUpload, useUploads } from '../store/uploads';
import { getUploadRows, summariseUploads, type UploadRow } from '../utils/upload-rows';

/**
 * Every book on its way in, on whatever page the person is. Uploads and the AI carry on while
 * they work elsewhere.
 */
export function UploadPanel() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const uploads = useUploads((state) => state.uploads);
  const isExpanded = useUploads((state) => state.isExpanded);
  const { data } = useQuery(importQueries.list());
  const [stopping, setStopping] = useState<UploadRow | null>(null);
  useImportSync(data?.items);

  const refresh = () => queryClient.invalidateQueries({ queryKey: importQueries.all() });
  const retry = useMutation({
    ...importMutations.retry(),
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t start this book again.')),
    onSettled: refresh
  });
  const remove = useMutation({
    ...importMutations.remove(),
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t remove this upload.')),
    onSettled: refresh
  });

  const rows = getUploadRows(uploads, data?.items ?? []);
  const isSending = uploads.some(({ status }) => status !== 'FAILED');

  // Only this tab holds the files, so leaving now loses them
  useEffect(() => {
    if (!isSending) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isSending]);

  if (rows.length === 0) return null;
  const { title, detail, isBusy } = summariseUploads(rows);

  function dismiss(row: UploadRow) {
    if (row.source === 'BROWSER') cancelUpload(row.key);
    else if (row.state === 'QUEUED' || row.state === 'PROCESSING') setStopping(row);
    else remove.mutate(row.key);
  }

  function stop({ key, bookPath }: UploadRow) {
    remove.mutate(key, {
      onSuccess: () => {
        setStopping(null);
        // The book went with it, so its own pages have nothing left to show
        if (bookPath && (pathname === bookPath || pathname.startsWith(bookPath + '/'))) {
          router.push('/dashboard/books');
        }
        void queryClient.invalidateQueries({ queryKey: bookQueries.all() });
      }
    });
  }

  return (
    <section
      aria-label='Book uploads'
      data-slot='upload-panel'
      className='bg-popover text-popover-foreground ring-foreground/10 absolute inset-x-0 bottom-0 z-20 flex flex-col border-t shadow-lg sm:inset-x-auto sm:right-4 sm:w-96 sm:rounded-t-xl sm:border-t-0 sm:ring-1'
    >
      <header className='flex items-center gap-1 py-2 pr-2 pl-4'>
        <div className='min-w-0 flex-1'>
          <h2 role='status' className='truncate text-sm font-semibold'>
            {title}
          </h2>
          {detail && <p className='text-muted-foreground truncate text-sm'>{detail}</p>}
        </div>
        <Button
          variant='ghost'
          size='icon'
          aria-expanded={isExpanded}
          aria-controls='upload-rows'
          aria-label={isExpanded ? 'Hide uploads' : 'Show uploads'}
          onClick={() => useUploads.setState({ isExpanded: !isExpanded })}
        >
          <Icons.chevronDown className={cn('transition-transform', !isExpanded && 'rotate-180')} />
        </Button>
        {!isBusy && (
          <Button
            variant='ghost'
            size='icon'
            aria-label='Clear uploads'
            onClick={() => rows.forEach(dismiss)}
          >
            <Icons.close />
          </Button>
        )}
      </header>
      <ul
        id='upload-rows'
        hidden={!isExpanded}
        tabIndex={-1}
        className='max-h-[min(20rem,45dvh)] overflow-y-auto overscroll-contain border-t'
      >
        {rows.map((row) => (
          <UploadItem
            key={row.key}
            row={row}
            isRetrying={retry.isPending && retry.variables === row.key}
            onRetry={() =>
              row.source === 'BROWSER' ? retryUpload(row.key) : retry.mutate(row.key)
            }
            onDismiss={() => dismiss(row)}
          />
        ))}
      </ul>
      <ConfirmDialog
        open={stopping !== null}
        onOpenChange={(open) => !open && setStopping(null)}
        title={`Stop working on ${stopping?.title ?? 'this book'}?`}
        description='The book and everything the AI has written for it so far are deleted. You can upload the file again later.'
        confirmLabel='Stop and delete'
        cancelLabel='Keep going'
        destructive
        loading={remove.isPending}
        onConfirm={() => stopping && stop(stopping)}
      />
    </section>
  );
}

function UploadItem({
  row,
  isRetrying,
  onRetry,
  onDismiss
}: {
  row: UploadRow;
  isRetrying: boolean;
  onRetry: () => void;
  onDismiss: () => void;
}) {
  const { title, state, text, progress, duplicateTitle } = row;
  const isProblem = state === 'FAILED' || state === 'UNFINISHED';
  const isFinished = state === 'READY' || isProblem;
  const Icon = isProblem ? Icons.alertCircle : state === 'READY' ? Icons.circleCheck : null;

  return (
    <li className='flex flex-col gap-1.5 border-b px-4 py-2.5 last:border-b-0'>
      <div className='flex items-center gap-1'>
        <div className='min-w-0 flex-1 text-sm'>
          <p className='truncate font-medium' title={title}>
            {title}
          </p>
          <p
            className={cn(
              'flex gap-1',
              isProblem
                ? 'text-destructive'
                : state === 'READY'
                  ? 'text-success'
                  : 'text-muted-foreground'
            )}
          >
            {Icon && <Icon aria-hidden className='mt-0.5 size-4 shrink-0' />}
            <span className='min-w-0 tabular-nums'>{text}</span>
          </p>
          {duplicateTitle && (
            <p className='text-warning flex gap-1'>
              <Icons.warning aria-hidden className='mt-0.5 size-4 shrink-0' />
              <span className='min-w-0'>{duplicateTitle} is already in the library</span>
            </p>
          )}
        </div>
        {row.canRetry && (
          <Button
            variant='outline'
            size='sm'
            disabled={isRetrying}
            aria-label={`Try ${title} again`}
            onClick={onRetry}
          >
            Try again
          </Button>
        )}
        {state === 'READY' && row.bookId && (
          <Link
            href={`${row.bookPath ?? `/dashboard/books/${row.bookId}`}/chapters-summary`}
            aria-label={`Check ${title}`}
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
          >
            Check
          </Link>
        )}
        <Button
          variant='ghost'
          size='icon'
          aria-label={isFinished ? `Remove ${title} from this list` : `Cancel ${title}`}
          onClick={onDismiss}
        >
          <Icons.close />
        </Button>
      </div>
      {progress !== null && <Progress value={progress} aria-label={`${title}: ${text}`} />}
    </li>
  );
}
