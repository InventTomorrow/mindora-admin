import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'),
      // Next swaps this marker package for its own build-time check
      'server-only': new URL('./src/test/server-only.ts', import.meta.url).pathname.replace(
        /^\/(\w:)/,
        '$1'
      )
    }
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts']
  }
});
