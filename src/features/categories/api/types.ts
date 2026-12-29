export const CATEGORY_STATUSES = ['ACTIVE', 'INACTIVE', 'ARCHIVED'] as const;
export type CategoryStatus = (typeof CATEGORY_STATUSES)[number];

export type Category = {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  coverUrl?: string | null;
  icon: string | null;
  sortOrder: number;
  status: CategoryStatus;
  /** Active, and so is its parent. */
  visibleInApp: boolean;
  bookCount: number;
  publishedBookCount: number;
};

export type Tag = { id: string; name: string; bookCount: number };

export const CATEGORY_PAGE_SIZE = 12;
export const TAG_PAGE_SIZE = 24;
