import { PageLoader } from '@/components/layout/page-loader';
import Providers from '@/components/layout/providers';
import { Splash } from '@/components/layout/splash';
import { fontSans } from '@/components/themes/font.config';
import { NotificationToaster } from '@/features/notifications/components/notification-toaster';
import type { Metadata, Viewport } from 'next';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { ReactNode } from 'react';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: { default: 'Mindora Admin', template: '%s | Mindora Admin' },
  description: 'Create, review and publish Mindora’s visual book experiences.',
  // Dashboard users only: nothing here belongs in search results
  robots: { index: false, follow: false }
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f8fa' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1013' }
  ]
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang='en' suppressHydrationWarning className={fontSans.variable}>
      <body className='bg-background overflow-x-hidden font-sans antialiased'>
        <Splash />
        <PageLoader />
        <NuqsAdapter>
          <Providers>
            <NotificationToaster />
            {children}
          </Providers>
        </NuqsAdapter>
      </body>
    </html>
  );
}
