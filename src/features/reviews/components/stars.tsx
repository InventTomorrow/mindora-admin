import { Icons } from '@/components/icons';

/** Five stars, read out as "4 out of 5 stars". */
export function Stars({ rating }: { rating: number }) {
  return (
    <span role='img' aria-label={`${rating} out of 5 stars`} className='inline-flex gap-0.5'>
      {[1, 2, 3, 4, 5].map((star) => {
        const Icon = star <= rating ? Icons.starFilled : Icons.star;
        return (
          <Icon
            key={star}
            aria-hidden
            className={star <= rating ? 'size-4' : 'text-muted-foreground size-4'}
          />
        );
      })}
    </span>
  );
}
