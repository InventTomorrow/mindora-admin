import { getBook } from '@/features/books/api/data';
import { bookPath } from '@/lib/catalog-paths';
import { orNotFound } from '@/lib/server/or-not-found';
import { redirect } from 'next/navigation';

export default async function LegacyVisualSummary({
  params
}: PageProps<'/dashboard/books/[bookId]/visual-summary'>) {
  const { bookId } = await params;
  redirect(bookPath(await orNotFound(getBook(bookId))) + '/chapters-summary');
}
