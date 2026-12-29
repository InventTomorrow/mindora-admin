import { getBookPage } from '@/features/books/api/data';
import { SummaryView } from '@/features/book-content/components/summary-view';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';

type Props = PageProps<'/dashboard/books/[bookId]/summary'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('Summary', params);

export default async function SummaryPage({ params, searchParams }: Props) {
  const { id: bookId } = await getBookPage((await params).bookId, '/summary', searchParams);
  return (
    <SectionPage bookId={bookId} section='summary'>
      <SummaryView bookId={bookId} />
    </SectionPage>
  );
}
