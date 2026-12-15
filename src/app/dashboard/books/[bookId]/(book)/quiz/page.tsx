import { QuizView } from '@/features/book-content/components/quiz-view';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';

type Props = PageProps<'/dashboard/books/[bookId]/quiz'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('Quiz', params);

export default async function QuizPage({ params }: Props) {
  const { bookId } = await params;
  return (
    <SectionPage bookId={bookId} section='quiz'>
      <QuizView bookId={bookId} />
    </SectionPage>
  );
}
