import { cn } from '@/lib/utils';

const initials = (name: string) =>
  name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

/** Initials beside a name that is always written out, so it's hidden from screen readers. */
export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden='true'
      className={cn(
        'bg-secondary text-secondary-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold select-none',
        className
      )}
    >
      {initials(name)}
    </span>
  );
}
