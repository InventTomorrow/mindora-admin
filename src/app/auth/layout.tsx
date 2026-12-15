import type { ReactNode } from 'react';
import { BrandMark } from '@/components/brand-mark';
import { FlatplanArt } from '@/features/auth/components/flatplan-art';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className='grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]'>
      <main className='flex flex-col px-6 py-8 sm:px-10'>
        <div className='flex items-center gap-2.5'>
          <BrandMark />
          <span className='text-base font-semibold'>Mindora Admin</span>
        </div>
        <div className='mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12'>
          {children}
        </div>
      </main>
      <div className='bg-sidebar hidden items-center justify-center border-l p-12 lg:flex'>
        <FlatplanArt />
      </div>
    </div>
  );
}
