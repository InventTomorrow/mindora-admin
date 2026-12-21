import { notFound } from 'next/navigation';

// This page's own metadata wins over not-found.tsx's, so it names the tab itself
export const metadata = {
  title: 'Page not found'
};

// Next only uses nested not-found.tsx for notFound() calls, so unknown /dashboard/* URLs
// land here and get the in-shell 404 instead of the bare root one.
export default async function CatchAllPage() {
  notFound();
}
