import { getBookPage } from '@/features/books/api/data';
import { ChapterSummaryView } from '@/features/book-content/components/chapter-summary-view';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';

type Props = PageProps<'/dashboard/books/[bookId]/chapters-summary'>;

export const generateMetadata = ({ params }: Props) =>
  getSectionMetadata('Chapters Summary', params);

export default async function ChapterSummaryPage({ params, searchParams }: Props) {
  const { id: bookId } = await getBookPage(
    (await params).bookId,
    '/chapters-summary',
    searchParams
  );
  return (
    <SectionPage bookId={bookId} section='visual-summary'>
      <ChapterSummaryView bookId={bookId} />
    </SectionPage>
  );
}
