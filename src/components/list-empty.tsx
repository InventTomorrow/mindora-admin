import type { ReactNode } from 'react';
import { Icons } from '@/components/icons';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';

/** What a list shows when it has nothing: why, and the next thing to do. */
export function ListEmpty({
  icon,
  title,
  description,
  action
}: {
  icon: keyof typeof Icons;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const Icon = Icons[icon];
  return (
    <Empty className='py-12'>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
}
