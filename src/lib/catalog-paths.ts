type CatalogLink = { id: string; slug?: string | null };

export const bookPath = ({ id, slug }: CatalogLink) =>
  `/dashboard/books/${encodeURIComponent(slug || id)}`;
export const authorPath = ({ id, slug }: CatalogLink) =>
  `/dashboard/authors/${encodeURIComponent(slug || id)}`;
