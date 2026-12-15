'use client';

import type { ReactNode } from 'react';
import ThemeProvider from '@/components/themes/theme-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import QueryProvider from './query-provider';

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute='class'
      defaultTheme='system'
      enableSystem
      disableTransitionOnChange
      enableColorScheme
    >
      <TooltipProvider>
        <QueryProvider>{children}</QueryProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
