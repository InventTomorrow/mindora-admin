import type { Category } from '../api/types';

/**
 * Choices for a category picker, subcategories written as "Finance › Pricing". Hidden categories
 * are left out unless they are in `keepIds`, so a book never loses the one it already has.
 */
export function toCategoryOptions(categories: Category[], keepIds: (string | null)[] = []) {
  const names = new Map(categories.map((category) => [category.id, category.name]));
  return categories
    .filter((category) => category.visibleInApp || keepIds.includes(category.id))
    .map((category) => {
      const parent = category.parentId && names.get(category.parentId);
      const label = parent ? `${parent} › ${category.name}` : category.name;
      return { value: category.id, label: category.visibleInApp ? label : `${label} (hidden)` };
    });
}
