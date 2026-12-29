import { randomUUID } from 'node:crypto';
import type { BookDifficulty, BookIntake, BookStatus } from '@/features/books/api/types';
import type { CategoryStatus } from '@/features/categories/api/types';
import { toSlug } from '@/features/categories/schemas/category';
import type { SectionName, SectionValues } from '@/features/book-content/schemas/content';
import type { Preferences } from '@/features/account/schemas/account';
import type { BookImport } from '@/features/imports/api/types';
import type { Invoice, Plan, Subscription } from '@/features/billing/api/types';
import type { UserNotification } from '@/features/notifications/api/types';
import type { ReviewStatus } from '@/features/reviews/api/types';
import type { Settings } from '@/features/settings/schemas/settings';
import type { MemberStatus } from '@/features/team/api/types';
import type { Currency } from '@/lib/money';
import type { Channel } from '@/lib/channels';
import type { UserRole } from '@/lib/permissions';
import { LANGUAGE_OPTIONS } from '@/features/books/constants/options';
import type { ManagedOption } from '@/features/managed-options/api';
import { createBilling, seedFeatureId } from './seed-billing';
import { createContent, createReviews } from './seed-content';
import {
  SEED_AUTHOR_PROFILES,
  SEED_NOTIFICATIONS,
  SEED_BOOKS,
  SEED_ADMIN_USERS,
  SEED_TAGS,
  SEED_TAXONOMY
} from './seed';

export type AdminUserRecord = {
  id: string;
  name: string | null;
  email: string;
  role: UserRole;
  status: MemberStatus;
  lastActiveAt: string | null;
};

export type CategoryRecord = {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  status: CategoryStatus;
};

export type AuthorRecord = {
  id: string;
  slug?: string;
  name: string;
  bio: string | null;
  websiteUrl: string | null;
  profileImageUrl: string | null;
  eraStartYear: number | null;
  eraEndYear: number | null;
  isAlive: boolean | null;
  nationality: string | null;
  updatedAt: string;
};

export type TagRecord = { id: string; name: string };

export type BookRecord = {
  id: string;
  slug?: string;
  title: string;
  subtitle: string | null;
  authorIds: string[];
  edition: string | null;
  isbn: string | null;
  language: string;
  coverUrl: string | null;
  description: string | null;
  difficulty: BookDifficulty | null;
  audience: string | null;
  readingMinutes: number | null;
  status: BookStatus;
  intake: BookIntake;
  primaryCategoryId: string | null;
  secondaryCategoryIds: string[];
  tagIds: string[];
  assignedEditorId: string | null;
  hasEvidence: boolean;
  hasRights: boolean;
  revision: number;
  createdAt: string;
  updatedAt: string;
  updatedById: string | null;
};

export type SectionRecord<S extends SectionName = SectionName> = {
  value: SectionValues[S];
  revision: number;
  updatedAt: string;
  updatedById: string | null;
  writtenBy: 'AI' | 'USER';
  /** Written by the stand-in for the AI, so the words aren't about the book. */
  isPlaceholder: boolean;
  /** Gone as soon as someone changes the part. */
  approval: { at: string; byId: string } | null;
};

/** A file someone uploaded. Times are in milliseconds, 0 until they happen. */
export type ImportRecord = Pick<
  BookImport,
  'id' | 'fileName' | 'size' | 'status' | 'duplicateOf' | 'error' | 'createdAt'
> & {
  userId: string;
  received: { size: number; isGenuine: boolean } | null;
  bookId: string | null;
  queuedAt: number;
  startedAt: number;
  attempts: number;
};

/** Parts nobody has started are missing. */
export type BookContentRecord = { [S in SectionName]?: SectionRecord<S> };

export type ReviewRecord = {
  id: string;
  bookId: string;
  userId: string;
  rating: number;
  text: string;
  status: ReviewStatus;
  hiddenReason: string | null;
  createdAt: string;
};

export type UserRecord = {
  id: string;
  name: string;
  email: string;
  emailVerifiedAt: string | null;
  joinedAt: string;
  suspension: { reason: string | null; at: string } | null;
  billingChannels: Channel[];
  countryCode?: string | null;
  preferredCurrency?: Currency | null;
};

export type PlanRecord = Omit<Plan, 'subscriberCount'>;

// All fixture subscriptions include a full price and period.
export type SubscriptionRecord = {
  [K in Exclude<keyof Subscription, 'user' | 'plan' | 'invoiceManaged'>]: NonNullable<
    Subscription[K]
  >;
} & {
  userId: string;
  planId: string;
  invoiceManaged?: boolean;
  /** Full periods already behind it, counted from `startedOn`. */
  periodsBilled: number;
};

export type InvoiceRecord = Omit<Invoice, 'user' | 'isOverdue' | 'total'> & {
  userId: string;
  /** Who it was for, kept when their account is deleted. */
  billedTo?: { name: string; email: string };
  subscriptionId: string | null;
  overdueReported: boolean;
};

export type NotificationRecord = UserNotification & { userId: string };

export type MockDb = {
  users: UserRecord[];
  plans: PlanRecord[];
  managedOptions: ManagedOption[];
  subscriptions: SubscriptionRecord[];
  invoices: InvoiceRecord[];
  settings: Settings;
  notifications: NotificationRecord[];
  preferences: Map<string, Preferences>;
  adminUsers: AdminUserRecord[];
  sessions: Map<string, { userId: string; expiresAt: string }>;
  invites: Map<string, string>;
  categories: CategoryRecord[];
  tags: TagRecord[];
  authors: AuthorRecord[];
  books: BookRecord[];
  content: Map<string, BookContentRecord>;
  imports: ImportRecord[];
  images: Map<string, { owner: string; size: number; bytes?: Uint8Array<ArrayBuffer> }>;
  reviews: ReviewRecord[];
};

/** Raise it when records change shape, so a running dev server starts again from the seed. */
const VERSION = 7;

// Dev reloads modules on every edit; the store has to outlive them
const globalStore = globalThis as typeof globalThis & {
  mindoraMock?: { version: number; db: MockDb };
};

export function resetDb() {
  globalStore.mindoraMock = { version: VERSION, db: createDb() };
  return globalStore.mindoraMock.db;
}

export const getDb = (): MockDb =>
  globalStore.mindoraMock?.version === VERSION ? globalStore.mindoraMock.db : resetDb();

export const newId = (prefix: string) => `${prefix}_${randomUUID().slice(0, 8)}`;

export function catalogSlug(name: string, kind: 'author' | 'book', records: { slug?: string }[]) {
  const value = name
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .slice(0, 120)
    .replace(/^-|-$/g, '');
  const base =
    /^(new|options|bulk|nationalities|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/.test(value)
      ? `${kind}-${value}`
      : value || kind;
  let slug = base;
  for (let suffix = 2; records.some((record) => record.slug === slug); suffix++)
    slug = `${base}--${suffix}`;
  return slug;
}

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const categoryId = (name: string) => `cat_${toSlug(name)}`;
const authorId = (name: string) => `author_${toSlug(name)}`;
const tagId = (name: string) => `tag_${toSlug(name)}`;

const createNotifications = () =>
  SEED_NOTIFICATIONS.map(({ hours, ...notification }, i) => ({
    ...notification,
    id: `note_${i + 1}`,
    createdAt: hoursAgo(hours)
  }));

function createDb(): MockDb {
  const categories = SEED_TAXONOMY.flatMap(({ name, icon, description, children }, i) => [
    {
      id: categoryId(name),
      parentId: null,
      name,
      slug: toSlug(name),
      description,
      icon,
      sortOrder: i,
      status: 'ACTIVE' as CategoryStatus
    },
    ...children.map((child, j) => ({
      id: categoryId(child),
      parentId: categoryId(name),
      name: child,
      slug: toSlug(child),
      description: null,
      icon: null,
      sortOrder: j,
      status: (child === 'Digital business' ? 'INACTIVE' : 'ACTIVE') as CategoryStatus
    }))
  ]);

  const books = SEED_BOOKS.map(
    ({ main, authors, also = [], tags = [], editor = 'user_editor', ...book }, i): BookRecord => ({
      subtitle: null,
      edition: null,
      isbn: null,
      language: 'en',
      coverUrl: null,
      description: null,
      difficulty: null,
      audience: null,
      readingMinutes: null,
      status: 'DRAFT',
      intake: 'FILE',
      hasEvidence: false,
      hasRights: false,
      ...book,
      id: `book_${i + 1}`,
      slug: catalogSlug(book.title, 'book', []),
      authorIds: authors.map(authorId),
      primaryCategoryId: main && categoryId(main),
      secondaryCategoryIds: also.map(categoryId),
      tagIds: tags.map(tagId),
      assignedEditorId: editor,
      revision: 1 + (i % 4),
      createdAt: hoursAgo(900 - i * 20),
      updatedAt: hoursAgo(1 + i * 9),
      updatedById: i % 3 ? 'user_editor' : 'user_admin'
    })
  );

  const billing = createBilling();
  const featureNames = [
    ...new Set([
      ...billing.plans.flatMap((plan) => plan.features),
      'Unlimited saved books',
      'Book summaries',
      'Chapter summary cards',
      'Study flashcards',
      'Practice quizzes',
      'Summary highlights',
      'Learning progress'
    ])
  ];
  const audienceNames = [
    ...new Set([
      'General readers',
      'Students and lifelong learners',
      'Professionals',
      'Founders and small business owners',
      ...books.flatMap((book) => (book.audience ? [book.audience] : []))
    ])
  ];
  return {
    ...billing,
    managedOptions: [
      ...featureNames.map((name): ManagedOption => ({
        id: seedFeatureId(name),
        kind: 'PLAN_FEATURE',
        key: name.toLowerCase(),
        name,
        visible: true
      })),
      ...LANGUAGE_OPTIONS.map(({ value, label }): ManagedOption => ({
        id: `language_${value}`,
        kind: 'LANGUAGE',
        key: value,
        name: label,
        visible: true
      })),
      ...audienceNames.map((name): ManagedOption => ({
        id: `audience_${toSlug(name)}`,
        kind: 'AUDIENCE',
        key: name,
        name,
        visible: true
      }))
    ],
    notifications: createNotifications(),
    preferences: new Map(),
    adminUsers: SEED_ADMIN_USERS.map((person, i) => ({
      ...person,
      lastActiveAt: person.status === 'INVITED' ? null : hoursAgo(i * 26 + 1)
    })),
    sessions: new Map(),
    invites: new Map([[randomUUID(), 'user_invited']]),
    categories,
    authors: [...new Set(SEED_BOOKS.flatMap((book) => book.authors))].map((name, i) => ({
      id: authorId(name),
      slug: catalogSlug(name, 'author', []),
      name,
      bio: null,
      websiteUrl: null,
      profileImageUrl: null,
      eraStartYear: null,
      eraEndYear: null,
      isAlive: null,
      nationality: null,
      ...SEED_AUTHOR_PROFILES[name],
      updatedAt: hoursAgo(5 + i * 13)
    })),
    tags: SEED_TAGS.map((name) => ({ id: tagId(name), name })),
    books,
    content: createContent(hoursAgo(30)),
    imports: [],
    images: new Map(),
    reviews: createReviews(hoursAgo)
  };
}
