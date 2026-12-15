import { NextResponse, type NextRequest } from 'next/server';
import { getInvoice } from '@/features/billing/api/data';
import { renderInvoicePdf } from '@/features/billing/pdf/invoice-pdf';
import { getSettings } from '@/features/settings/api/data';
import { toErrorResponse } from '@/lib/server/error-response';

/** The backend checks the session and the permission when it hands over the invoice. */
export async function GET(_: NextRequest, ctx: RouteContext<'/api/invoices/[invoiceId]/pdf'>) {
  try {
    const { invoiceId } = await ctx.params;
    const [invoice, settings] = await Promise.all([getInvoice(invoiceId), getSettings()]);
    const pdf = await renderInvoicePdf(invoice, settings);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${invoice.number.replace(/[^\w-]/g, '')}.pdf"`,
        'Cache-Control': 'private, no-store'
      }
    });
  } catch (error) {
    return toErrorResponse(error, 'Invoice PDF failed');
  }
}
