import { BrandMark } from '@/components/brand-mark';
import { BookShowcase } from '@/features/auth/components/book-showcase';
import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className='grid min-h-dvh grid-rows-[1fr_auto] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:grid-rows-1'>
      <main className='flex min-w-0 flex-col px-6 pt-8 sm:px-10 lg:pb-8'>
        <div className='flex items-center gap-2.5'>
          <BrandMark />
          <span className='text-base font-semibold'>Mindora Admin</span>
        </div>
        <div className='mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12'>
          {children}
        </div>
      </main>
      <BookShowcase />
    </div>
  );
}
