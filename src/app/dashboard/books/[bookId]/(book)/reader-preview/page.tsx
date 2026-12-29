import { bookPath } from '@/lib/catalog-paths';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { getBookPage } from '@/features/books/api/data';
import { getSection } from '@/features/book-content/api/data';
import { ReaderPreview } from '@/features/book-content/components/reader-preview';

export default async function ReaderPreviewPage({
  params,
  searchParams
}: PageProps<'/dashboard/books/[bookId]/reader-preview'>) {
  const book = await getBookPage((await params).bookId, '/reader-preview', searchParams);
  const bookId = book.id;
  const [about, summary, chapters, flashcards, quiz] = await Promise.all([
    getSection(bookId, 'about'),
    getSection(bookId, 'summary'),
    getSection(bookId, 'visual-summary'),
    getSection(bookId, 'flashcards'),
    getSection(bookId, 'quiz')
  ]);
  return (
    <section className='mx-auto w-full max-w-2xl space-y-4' aria-label='Reader preview'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div className='space-y-1'>
          <h2 className='text-lg font-semibold'>Reader preview</h2>
          <p className='text-muted-foreground text-sm'>
            Review the saved draft as a reader before publishing.
          </p>
        </div>
        <Link href={bookPath(book)} className={buttonVariants({ variant: 'outline' })}>
          Back to editing
        </Link>
      </div>
      <ReaderPreview
        book={book}
        about={about.value}
        summary={summary.value.paragraphs}
        chapters={chapters.value}
        flashcards={flashcards.value.items.filter(({ isActive }) => isActive)}
        quiz={quiz.value.items.filter(({ isActive }) => isActive)}
      />
    </section>
  );
}
