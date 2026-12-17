'use client';

import { useEffect } from 'react';
import { SplashScreen } from '@/components/layout/splash';
import { HOME_PATH } from '@/config/nav-config';

export function DashboardRedirect({ destination = HOME_PATH }: { destination?: string }) {
  // Commit the splash first. A full navigation clears the previous session's in-memory data.
  useEffect(() => {
    window.location.replace(destination);
  }, [destination]);

  return <SplashScreen loading />;
}
