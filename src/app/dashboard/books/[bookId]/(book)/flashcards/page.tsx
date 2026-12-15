import { FlashcardsView } from '@/features/book-content/components/flashcards-view';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';

type Props = PageProps<'/dashboard/books/[bookId]/flashcards'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('Flashcards', params);

export default async function FlashcardsPage({ params }: Props) {
  const { bookId } = await params;
  return (
    <SectionPage bookId={bookId} section='flashcards'>
      <FlashcardsView bookId={bookId} />
    </SectionPage>
  );
}
