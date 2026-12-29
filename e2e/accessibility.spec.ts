import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { open, signIn } from './support';

const SCREENS = [
  '/dashboard/overview',
  '/dashboard/authors',
  '/dashboard/authors/new',
  '/dashboard/authors/author_cal-newport',
  '/dashboard/books',
  '/dashboard/books?name=nothing-matches-this',
  '/dashboard/books/new',
  '/dashboard/books/book_1',
  '/dashboard/books/no-such-book',
  '/dashboard/categories',
  '/dashboard/categories?category=cat_finance',
  '/dashboard/categories?tab=tags',
  '/dashboard/team',
  '/dashboard/users',
  '/dashboard/users/user_1',
  '/dashboard/plans',
  '/dashboard/subscriptions',
  '/dashboard/invoices',
  '/dashboard/invoices/new',
  '/dashboard/invoices/inv_2',
  '/dashboard/settings',
  '/dashboard/notifications',
  '/dashboard/preferences',
  '/dashboard/profile'
];

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });

    for (const path of ['/auth/sign-in', ...SCREENS]) {
      test(`${path} passes axe and fits every width`, async ({ page }) => {
        if (path.startsWith('/dashboard')) await signIn(page.request, 'SUPER_ADMIN');
        await open(page, path);
        for (const width of [375, 768, 1280, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth
          );
          expect(overflow, `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
          if (width !== 375 && width !== 1280) continue;
          // Let colour transitions finish, or axe measures a colour halfway
          await page.waitForTimeout(400);
          const { violations } = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect(
            violations.map(({ id, nodes }) => ({
              id,
              where: nodes.slice(0, 4).map((n) => [n.target.join(' '), n.failureSummary])
            })),
            `at ${width}px`
          ).toEqual([]);
        }
      });
    }
  });
}
