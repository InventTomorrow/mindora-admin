import { getBookPage } from '@/features/books/api/data';
import { AboutView } from '@/features/book-content/components/about-view';
import { getSectionMetadata, SectionPage } from '@/features/book-content/components/section-page';

type Props = PageProps<'/dashboard/books/[bookId]/about'>;

export const generateMetadata = ({ params }: Props) => getSectionMetadata('About', params);

export default async function AboutPage({ params, searchParams }: Props) {
  const { id: bookId } = await getBookPage((await params).bookId, '/about', searchParams);
  return (
    <SectionPage bookId={bookId} section='about'>
      <AboutView bookId={bookId} />
    </SectionPage>
  );
}
