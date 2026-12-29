import type { Book } from '@/features/books/api/types';
import type { Paginated } from '@/lib/api-types';

export type Author = {
  id: string;
  slug?: string;
  name: string;
  bio: string | null;
  websiteUrl: string | null;
  profileImageUrl: string | null;
  imageSourceUrl?: string | null;
  imageCredit?: string | null;
  imageLicense?: string | null;
  eraStartYear: number | null;
  eraEndYear: number | null;
  isAlive: boolean | null;
  nationality: string | null;
  bookCount: number;
  updatedAt: string;
};

export type AuthorBook = Pick<
  Book,
  'id' | 'slug' | 'title' | 'authors' | 'edition' | 'coverUrl' | 'status'
>;

export type AuthorDetail = Author & { books: AuthorBook[] };

export type AuthorFilters = {
  page: number;
  pageSize: number;
  search?: string;
  sort?: string;
  lifeStatus?: string;
  eraYear?: string;
};

export type AuthorsResponse = Paginated<Author>;
