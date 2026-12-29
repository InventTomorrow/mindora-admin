/** List responses, in the backend's shape. */
export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pages: number;
};

export type NamedRef = { id: string; name: string; slug?: string };

export const joinNames = (refs: NamedRef[]) => refs.map((ref) => ref.name).join(', ');
