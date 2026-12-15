import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const Line = ({ className }: { className?: string }) => (
  <span className={cn('bg-foreground/20 block h-1 rounded-full', className)} />
);
const Block = ({ className }: { className?: string }) => (
  <span className={cn('bg-foreground/10 block rounded-sm', className)} />
);

const compare = (
  <div className='grid flex-1 grid-cols-2 gap-1.5'>
    <Block className='h-full' />
    <Block className='bg-foreground/25 h-full' />
  </div>
);
const framework = (
  <div className='grid flex-1 grid-cols-2 grid-rows-2 gap-1.5'>
    {[0, 1, 2, 3].map((i) => (
      <Block key={i} className='h-full' />
    ))}
  </div>
);
const list = (
  <div className='flex flex-1 flex-col justify-center gap-2'>
    {['w-full', 'w-4/5', 'w-11/12'].map((width) => (
      <div key={width} className='flex items-center gap-1.5'>
        <span className='border-foreground/30 size-2 shrink-0 rounded-full border' />
        <Line className={width} />
      </div>
    ))}
  </div>
);
const chart = (
  <div className='flex flex-1 items-end gap-1.5'>
    {['h-1/3', 'h-1/2', 'h-2/3', 'h-full'].map((height) => (
      <Block key={height} className={cn('flex-1', height)} />
    ))}
  </div>
);
const picture = <Block className='flex-1' />;

const CARDS: ReactNode[] = [
  null, // The opening card, drawn separately
  compare,
  picture,
  framework,
  list,
  chart,
  picture,
  compare,
  list,
  framework,
  chart,
  list
];

/** A book laid out as a short run of cards, in order: what people make here. */
export function FlatplanArt() {
  return (
    <div aria-hidden='true' className='grid w-full max-w-lg grid-cols-4 gap-x-4 gap-y-5'>
      {CARDS.map((body, i) => (
        <div key={i} className='flex flex-col gap-1.5'>
          <div
            className={cn(
              'flex aspect-[9/14] flex-col gap-2.5 rounded-md border p-2.5 shadow-xs',
              i === 0 ? 'bg-brand border-transparent' : 'bg-card'
            )}
          >
            {i === 0 ? (
              <div className='mt-auto flex flex-col gap-1.5'>
                <Line className='bg-brand-foreground h-1.5 w-full' />
                <Line className='bg-brand-foreground h-1.5 w-2/3' />
              </div>
            ) : (
              <>
                <Line className='bg-foreground/50 w-3/4' />
                {body}
              </>
            )}
          </div>
          <span className='text-muted-foreground text-xs tabular-nums'>{i + 1}</span>
        </div>
      ))}
    </div>
  );
}
