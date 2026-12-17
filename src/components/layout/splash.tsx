import { BrandMark } from '@/components/brand-mark';

/** Runs before the first paint, so a tab that has shown the splash never flashes it again. */
const ONCE_PER_TAB = `try{if(sessionStorage.getItem('splash'))document.documentElement.dataset.splash='seen';else sessionStorage.setItem('splash','1')}catch{document.documentElement.dataset.splash='seen'}`;

/**
 * Shown while the app opens. The timing is all CSS, so it goes away even when a script fails, and
 * clicks pass through it. The look is in styles/splash.css.
 */
export function Splash() {
  return (
    <>
      <script
        // A constant, with nothing from outside in it
        // oxlint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: ONCE_PER_TAB }}
      />
      <SplashScreen />
    </>
  );
}

/** The sign-in transition lasts until the next document replaces the form. */
export function SplashScreen({ loading = false }: { loading?: boolean }) {
  return (
    <div
      className={loading ? 'splash splash-loading' : 'splash'}
      role={loading ? 'status' : undefined}
      aria-label={loading ? 'Loading dashboard' : undefined}
      aria-hidden={!loading}
    >
      <BrandMark className='size-20 rounded-[22px]' />
      <p>Mindora Admin</p>
      {loading && (
        <span
          aria-hidden='true'
          className='border-muted-foreground/25 border-t-foreground size-5 rounded-full border-2 motion-safe:animate-spin'
        />
      )}
    </div>
  );
}
