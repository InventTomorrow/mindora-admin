import { describe, expect, it } from 'vitest';
import { HOME_PATH } from '@/config/nav-config';
import { toNextPath } from '../next-path';

describe('toNextPath', () => {
  it.each(['/dashboard', '/dashboard/books?status=DRAFT', '/dashboard/team'])('keeps %s', (next) =>
    expect(toNextPath(next)).toBe(next)
  );

  it.each([
    undefined,
    '',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/dashboard.evil.example',
    '/api/auth/sign-out',
    ['/dashboard', '/dashboard']
  ])('sends %s home', (next) => expect(toNextPath(next)).toBe(HOME_PATH));
});
