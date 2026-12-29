import { getBookPage } from '@/features/books/api/data';
import { FlashcardsView } from '@/features/book-content/components/flashcards-view';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';

type Props = PageProps<'/dashboard/books/[bookId]/flashcards'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('Flashcards', params);

export default async function FlashcardsPage({ params, searchParams }: Props) {
  const { id: bookId } = await getBookPage((await params).bookId, '/flashcards', searchParams);
  return (
    <SectionPage bookId={bookId} section='flashcards'>
      <FlashcardsView bookId={bookId} />
    </SectionPage>
  );
}
