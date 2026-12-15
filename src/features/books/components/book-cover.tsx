import Image from 'next/image';
import { joinNames, type NamedRef } from '@/lib/api-types';
import { cn } from '@/lib/utils';

const COLORS = ['bg-cover-1', 'bg-cover-2', 'bg-cover-3', 'bg-cover-4', 'bg-cover-5', 'bg-cover-6'];

const pickColor = (title: string) =>
  COLORS[[...title].reduce((sum, char) => sum + char.charCodeAt(0), 0) % COLORS.length];

/**
 * A book's cover, or one set in type when it has no image. Decorative: the title is always
 * written next to it. `thumb` is for rows, where only a letter is readable.
 */
export function BookCover({
  title,
  authors,
  coverUrl,
  size = 'full',
  className
}: {
  title: string;
  authors: NamedRef[];
  coverUrl: string | null;
  size?: 'thumb' | 'full';
  className?: string;
}) {
  const frame = cn(
    'relative aspect-[2/3] shrink-0 overflow-hidden',
    size === 'thumb' ? 'w-8 rounded-sm' : 'w-full rounded-md',
    className
  );

  if (coverUrl) {
    return (
      <div aria-hidden='true' className={frame}>
        <Image src={coverUrl} alt='' fill unoptimized className='object-cover' />
      </div>
    );
  }

  return (
    <div aria-hidden='true' className={cn(frame, pickColor(title), 'text-cover-foreground')}>
      {/* The spine */}
      <span className='bg-cover-foreground/20 absolute inset-y-0 left-0 w-[6%]' />
      {size === 'thumb' ? (
        <span className='flex h-full items-center justify-center pl-0.5 text-sm font-bold'>
          {title.replace(/^the /i, '').charAt(0)}
        </span>
      ) : (
        <div className='flex h-full flex-col justify-between p-5 pl-7'>
          <span className='line-clamp-5 text-xl leading-tight font-bold text-balance'>{title}</span>
          <span className='line-clamp-2 text-sm'>{joinNames(authors)}</span>
        </div>
      )}
    </div>
  );
}
