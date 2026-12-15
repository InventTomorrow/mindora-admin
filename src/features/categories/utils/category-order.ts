import type { Category } from '../api/types';

export type CategoryGroup = { category: Category; children: Category[] };

const bySortOrder = (a: Category, b: Category) => a.sortOrder - b.sortOrder;

/** Top-level categories in order, each with its subcategories in order. */
export function toCategoryGroups(categories: Category[]): CategoryGroup[] {
  return categories
    .filter((category) => category.parentId === null)
    .toSorted(bySortOrder)
    .map((category) => ({
      category,
      children: categories.filter((c) => c.parentId === category.id).toSorted(bySortOrder)
    }));
}

/** The list as it will be once the server has saved this order. */
export const applyOrder = (categories: Category[], orderedIds: string[]) =>
  categories.map((category) => {
    const position = orderedIds.indexOf(category.id);
    return position === -1 ? category : { ...category, sortOrder: position };
  });

export function moveId(ids: string[], id: string, to: number) {
  const rest = ids.filter((other) => other !== id);
  return rest.toSpliced(to, 0, id);
}
