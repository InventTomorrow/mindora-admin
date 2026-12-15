import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

const TONES = {
  neutral: 'text-muted-foreground',
  info: 'text-info',
  warning: 'text-warning',
  success: 'text-success',
  destructive: 'text-destructive'
} as const;

export type StatusStyle = {
  label: string;
  icon: keyof typeof Icons;
  tone: keyof typeof TONES;
};

/** A status is always words plus an icon; colour only backs them up. */
export function StatusLabel({
  label,
  icon,
  tone,
  className
}: StatusStyle & { className?: string }) {
  const Icon = Icons[icon];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap',
        TONES[tone],
        className
      )}
    >
      <Icon aria-hidden='true' className='size-4 shrink-0' />
      {label}
    </span>
  );
}
