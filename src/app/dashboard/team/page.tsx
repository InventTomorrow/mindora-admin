import type { Metadata } from 'next';
import PageContainer from '@/components/layout/page-container';
import { getCurrentStaff } from '@/features/auth/api/data';
import { InviteSheet } from '@/features/team/components/invite-sheet';
import { TeamListing } from '@/features/team/components/team-listing';
import { can } from '@/lib/permissions';
import { searchParamsCache } from '@/lib/searchparams';

export const metadata: Metadata = { title: 'Team and roles' };

export default async function TeamPage({ searchParams }: PageProps<'/dashboard/team'>) {
  const staff = await getCurrentStaff();
  if (!staff || !can(staff.role, 'team.manage')) {
    return <PageContainer access={false}>{null}</PageContainer>;
  }
  await searchParamsCache.parse(searchParams);

  return (
    <PageContainer
      pageTitle='Team and roles'
      pageDescription='Who can use this studio, and what each person can do.'
      pageHeaderAction={<InviteSheet />}
    >
      <TeamListing />
    </PageContainer>
  );
}
