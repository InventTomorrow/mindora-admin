import { VisualSummaryView } from '@/features/book-content/components/visual-summary-view';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';

type Props = PageProps<'/dashboard/books/[bookId]/visual-summary'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('Visual summary', params);

export default async function VisualSummaryPage({ params }: Props) {
  const { bookId } = await params;
  return (
    <SectionPage bookId={bookId} section='visual-summary'>
      <VisualSummaryView bookId={bookId} />
    </SectionPage>
  );
}
