import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/features/auth/api/data';
import { UserListing } from '@/features/users/components/user-listing';
import { AddUser } from '@/features/users/components/user-sheet';
import { searchParamsCache } from '@/lib/searchparams';

export const metadata: Metadata = { title: 'Users' };

export default async function UsersPage({ searchParams }: PageProps<'/dashboard/users'>) {
  if (!(await hasPermission('users.manage'))) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  await searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Users'
      pageDescription='People who read in the mobile app. Manage dashboard users under Team and roles.'
      pageHeaderAction={<AddUser />}
    >
      <UserListing />
    </PageContainer>
  );
}
