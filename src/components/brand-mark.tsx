import { BRAND_MARK_PATHS } from '@/config/brand';
import { cn } from '@/lib/utils';

/** The app's open book. Put the name next to it: on its own it says nothing to a screen reader. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden='true'
      className={cn(
        'bg-primary text-primary-foreground block size-8 shrink-0 rounded-lg',
        className
      )}
    >
      <svg
        viewBox='0 0 512 512'
        fill='none'
        stroke='currentColor'
        strokeWidth={24}
        strokeLinecap='round'
        strokeLinejoin='round'
        // Menus and buttons size every icon inside them
        className='size-full!'
      >
        {BRAND_MARK_PATHS.map((path) => (
          <path key={path} d={path} pathLength={1} />
        ))}
      </svg>
    </span>
  );
}
