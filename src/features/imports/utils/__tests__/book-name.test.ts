import { describe, expect, it } from 'vitest';
import { readFileName } from '../book-name';

describe('readFileName', () => {
  it.each([
    ['deep_work - Cal Newport.pdf', 'Deep work', 'Cal Newport'],
    ['The Lean Startup.epub', 'The Lean Startup', null],
    ['zero-to-one.pdf', 'Zero to one', null],
    ['Catch-22 – Joseph Heller.txt', 'Catch-22', 'Joseph Heller'],
    ['Man-made Life.pdf', 'Man-made Life', null],
    ['گلستان - سعدی.pdf', 'گلستان', 'سعدی'],
    ['.pdf', 'Untitled book', null]
  ])('%s', (fileName, title, author) => {
    expect(readFileName(fileName)).toEqual({ title, author });
  });
});
