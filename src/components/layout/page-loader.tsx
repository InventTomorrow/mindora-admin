import NextTopLoader from 'nextjs-toploader';

/**
 * A line that keeps sweeping across the top while the next page loads. It doesn't show a
 * percentage, because nobody knows how long the server will take. The look is in
 * styles/page-loader.css.
 */
export function PageLoader() {
  return (
    <NextTopLoader
      showSpinner={false}
      crawl={false}
      speed={250}
      // The library moves the element with role="bar" itself, so it gets one nobody can see
      template='<span role="bar" hidden></span><div class="page-loader" aria-hidden="true"></div>'
    />
  );
}
