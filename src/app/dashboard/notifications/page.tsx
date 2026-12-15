import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import Link from 'next/link';
import { createLoader, parseAsBoolean, parseAsInteger } from 'nuqs/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { buttonVariants } from '@/components/ui/button';
import { getNotifications } from '@/features/notifications/api/data';
import { notificationQueries } from '@/features/notifications/api/queries';
import { NotificationList } from '@/features/notifications/components/notification-list';
import { toNotificationFilters } from '@/features/notifications/utils/filters';
import { getQueryClient } from '@/lib/query-client';

export const metadata: Metadata = { title: 'Notifications' };

const loadQuery = createLoader({
  page: parseAsInteger.withDefault(1),
  unread: parseAsBoolean.withDefault(false)
});

export default async function NotificationsPage({
  searchParams
}: PageProps<'/dashboard/notifications'>) {
  const { page, unread } = await loadQuery(searchParams);
  const filters = toNotificationFilters(page, unread);
  const queryClient = getQueryClient();
  await queryClient.query({
    ...notificationQueries.list(filters),
    queryFn: () => getNotifications(filters)
  });

  return (
    <PageContainer
      pageTitle='Notifications'
      pageHeaderAction={
        <Link href='/dashboard/preferences' className={buttonVariants({ variant: 'outline' })}>
          <Icons.adjustments /> Choose what you hear about
        </Link>
      }
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <NotificationList />
      </HydrationBoundary>
    </PageContainer>
  );
}
