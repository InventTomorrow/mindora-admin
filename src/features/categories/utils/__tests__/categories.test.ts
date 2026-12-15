import { describe, expect, it } from 'vitest';
import type { Category } from '../../api/types';
import { toCategoryOptions } from '../category-options';
import { applyOrder, moveId, toCategoryGroups } from '../category-order';

const make = (id: string, over: Partial<Category> = {}): Category => ({
  id,
  parentId: null,
  name: id,
  slug: id,
  description: null,
  icon: null,
  sortOrder: 0,
  status: 'ACTIVE',
  visibleInApp: true,
  bookCount: 0,
  publishedBookCount: 0,
  ...over
});

describe('toCategoryGroups', () => {
  it('sorts each level and keeps children with their parent', () => {
    const groups = toCategoryGroups([
      make('Focus', { parentId: 'Mindset', sortOrder: 1 }),
      make('Mindset', { sortOrder: 1 }),
      make('Habits', { parentId: 'Mindset', sortOrder: 0 }),
      make('Finance', { sortOrder: 0 })
    ]);
    expect(
      groups.map(({ category, children }) => [category.id, children.map((c) => c.id)])
    ).toEqual([
      ['Finance', []],
      ['Mindset', ['Habits', 'Focus']]
    ]);
  });
});

describe('reordering', () => {
  it('moves one item and leaves the rest in order', () => {
    expect(moveId(['a', 'b', 'c'], 'a', 2)).toEqual(['b', 'c', 'a']);
    expect(moveId(['a', 'b', 'c'], 'c', 0)).toEqual(['c', 'a', 'b']);
  });

  it('only renumbers the categories that were reordered', () => {
    const list = [make('a'), make('b', { sortOrder: 1 }), make('other', { sortOrder: 7 })];
    expect(applyOrder(list, ['b', 'a']).map((c) => c.sortOrder)).toEqual([1, 0, 7]);
  });
});

describe('toCategoryOptions', () => {
  const categories = [
    make('Finance'),
    make('Pricing', { parentId: 'Finance' }),
    make('Old', { visibleInApp: false })
  ];

  it('names subcategories with their parent and leaves hidden ones out', () => {
    expect(toCategoryOptions(categories)).toEqual([
      { value: 'Finance', label: 'Finance' },
      { value: 'Pricing', label: 'Finance › Pricing' }
    ]);
  });

  it('keeps a hidden category the book already has', () => {
    expect(toCategoryOptions(categories, ['Old'])).toContainEqual({
      value: 'Old',
      label: 'Old (hidden)'
    });
  });
});
