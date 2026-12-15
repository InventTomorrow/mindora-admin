import type { Book } from '@/features/books/api/types';
import type { Paginated } from '@/lib/api-types';

export type Author = {
  id: string;
  name: string;
  bio: string | null;
  websiteUrl: string | null;
  bookCount: number;
  updatedAt: string;
};

export type AuthorBook = Pick<Book, 'id' | 'title' | 'authors' | 'edition' | 'coverUrl' | 'status'>;

export type AuthorDetail = Author & { books: AuthorBook[] };

export type AuthorFilters = { page: number; pageSize: number; search?: string; sort?: string };

export type AuthorsResponse = Paginated<Author>;
