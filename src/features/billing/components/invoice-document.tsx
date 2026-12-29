import type { Settings } from '@/features/settings/schemas/settings';
import { BrandMark } from '@/components/brand-mark';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { BRAND_NAME, BRAND_TAGLINE } from '@/config/brand';
import { formatDay } from '@/lib/calendar-date';
import { formatMoney } from '@/lib/money';
import type { Invoice } from '../api/types';
import {
  describeAmountDue,
  INVOICE_QUOTE,
  INVOICE_THANKS,
  invoiceHelp
} from '../constants/invoice-copy';
import { formatPeriod } from '../utils/plan-period';

/** The invoice as the user gets it. `InvoicePdf` is the same thing for paper. */
export function InvoiceDocument({ invoice, settings }: { invoice: Invoice; settings: Settings }) {
  const { number, user, currency, lines, total, note, issuedOn, dueOn, period } = invoice;
  return (
    <article
      aria-label={`Invoice ${number}`}
      className='min-w-0 self-start overflow-hidden rounded-lg border'
    >
      <header className='bg-primary text-primary-foreground flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5 sm:px-8 sm:py-6'>
        <div className='flex items-center gap-3'>
          <BrandMark className='bg-primary-foreground text-primary size-11' />
          <div>
            <p className='text-xl leading-tight font-semibold'>{BRAND_NAME}</p>
            <p className='text-sm'>{BRAND_TAGLINE}</p>
          </div>
        </div>
        <div className='sm:text-right'>
          <p className='text-xl leading-tight font-semibold'>Invoice</p>
          <p className='text-sm tabular-nums'>{number}</p>
        </div>
      </header>

      <div className='p-5 sm:p-8'>
        <div className='flex flex-col flex-wrap justify-between gap-6 text-sm sm:flex-row'>
          <div className='min-w-0'>
            <p className='text-muted-foreground'>From</p>
            <p className='font-medium'>{settings.businessName}</p>
            {settings.businessAddress && (
              <p className='whitespace-pre-line'>{settings.businessAddress}</p>
            )}
            <p className='break-words'>{settings.billingEmail}</p>
          </div>
          <div className='min-w-0'>
            <p className='text-muted-foreground'>To</p>
            <p className='font-medium'>{user.name}</p>
            <p className='break-words'>{user.email}</p>
          </div>
          <dl className='grid grid-cols-[auto_1fr] content-start gap-x-4'>
            <dt className='text-muted-foreground'>Issued</dt>
            <dd>{formatDay(issuedOn)}</dd>
            <dt className='text-muted-foreground'>Due</dt>
            <dd className='font-medium'>{formatDay(dueOn)}</dd>
            {period && (
              <>
                <dt className='text-muted-foreground'>Period</dt>
                <dd>{formatPeriod(period)}</dd>
              </>
            )}
          </dl>
        </div>

        <Table className='mt-8'>
          <TableHeader>
            <TableRow>
              <TableHead className='pl-0'>Item</TableHead>
              <TableHead className='text-right'>Quantity</TableHead>
              <TableHead className='hidden text-right sm:table-cell'>Price</TableHead>
              <TableHead className='pr-0 text-right'>Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((line, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- a fixed list without IDs
              <TableRow key={i}>
                <TableCell className='pl-0 whitespace-normal'>{line.description}</TableCell>
                <TableCell className='text-right tabular-nums'>{line.quantity}</TableCell>
                <TableCell className='hidden text-right tabular-nums sm:table-cell'>
                  {formatMoney(line.unitPrice, currency)}
                </TableCell>
                <TableCell className='pr-0 text-right tabular-nums'>
                  {formatMoney(line.quantity * line.unitPrice, currency)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className='mt-4 flex flex-wrap items-baseline justify-between gap-x-6 text-base font-semibold'>
          <p>Total</p>
          <p className='text-xl tabular-nums'>{formatMoney(total, currency)}</p>
        </div>
        <p className='text-muted-foreground text-right text-sm'>{describeAmountDue(invoice)}</p>
        {note && <p className='mt-6 max-w-prose text-sm whitespace-pre-line'>{note}</p>}
      </div>

      <footer className='bg-muted grid gap-6 border-t p-5 sm:grid-cols-2 sm:p-8'>
        <figure>
          <blockquote className='text-base font-semibold text-balance'>
            “{INVOICE_QUOTE.lines.join(' ')}”
          </blockquote>
          <figcaption className='text-muted-foreground mt-1 text-sm'>
            {INVOICE_QUOTE.source}
          </figcaption>
        </figure>
        <div className='text-sm sm:text-right'>
          <p className='font-medium'>{INVOICE_THANKS}</p>
          {settings.billingEmail && (
            <p className='text-muted-foreground'>
              {invoiceHelp(number)} <span className='break-words'>{settings.billingEmail}</span>
            </p>
          )}
        </div>
      </footer>
    </article>
  );
}
