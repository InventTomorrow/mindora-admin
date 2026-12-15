import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { getUser } from '@/features/users/api/data';
import { userQueries } from '@/features/users/api/queries';
import { UserDetail } from '@/features/users/components/user-detail';
import { getQueryClient } from '@/lib/query-client';
import { orNotFound } from '@/lib/server/or-not-found';

type Props = PageProps<'/dashboard/users/[userId]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  if (!(await hasPermission('users.manage'))) return { title: 'User' };
  return { title: (await orNotFound(getUser((await params).userId))).name };
}

export default async function UserPage({ params }: Props) {
  if (!(await hasPermission('users.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  const { userId } = await params;
  const queryClient = getQueryClient();
  queryClient.setQueryData(userQueries.detail(userId).queryKey, await orNotFound(getUser(userId)));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <UserDetail id={userId} />
    </HydrationBoundary>
  );
}
