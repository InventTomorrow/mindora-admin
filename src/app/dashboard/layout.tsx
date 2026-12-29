import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { UnsavedChangesDialog } from '@/components/unsaved-changes/dialog';
import { getUserForShell } from '@/features/auth/api/data';
import { AdminUnavailable } from '@/features/auth/components/admin-unavailable';
import { UserProvider } from '@/features/auth/components/user-provider';
import { UploadDialog } from '@/features/imports/components/upload-dialog';
import { UploadPanel } from '@/features/imports/components/upload-panel';
import { can } from '@/lib/permissions';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, unavailable } = await getUserForShell();
  if (unavailable)
    return (
      <main className='flex min-h-dvh items-center justify-center p-6'>
        <AdminUnavailable />
      </main>
    );
  if (!user) redirect('/auth/sign-in');

  const canUpload =
    process.env.NEXT_PUBLIC_BOOK_UPLOADS_ENABLED === 'true' && can(user.role, 'books.manage');
  const sidebarState = (await cookies()).get('sidebar_state')?.value;

  return (
    <UserProvider user={user}>
      <KBar>
        {/* Fixed-height shell: the page is an inset panel with a single scroller. The 2.375rem
            icon rail leaves 12px either side of the 32px icons. */}
        <SidebarProvider
          defaultOpen={sidebarState !== 'false'}
          className='h-dvh'
          style={{ '--sidebar-width-icon': '2.375rem' } as CSSProperties}
        >
          <a
            href='#main-content'
            className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:ring-2'
          >
            Skip to content
          </a>
          <AppSidebar />
          <SidebarInset
            id='main-content'
            tabIndex={-1}
            // Collapsed, the icon rail box is 2px wider than its spacer: a 2px margin (not the
            // default 8px) leaves the same 8px gap on both sides of the rail
            className='md:ring-border min-h-0 min-w-0 overflow-hidden outline-none md:shadow-none md:ring-1 md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-0.5'
          >
            <Header />
            <div
              data-slot='page-scroller'
              // The upload panel floats over the corner, so the end of the page can scroll clear of it
              className='flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto has-[+[data-slot=upload-panel]]:pb-14'
            >
              {children}
            </div>
            {canUpload && <UploadPanel />}
          </SidebarInset>
        </SidebarProvider>
        {canUpload && <UploadDialog />}
        <UnsavedChangesDialog />
      </KBar>
    </UserProvider>
  );
}
