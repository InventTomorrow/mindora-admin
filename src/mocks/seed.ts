import type { AuthorRecord, BookRecord, NotificationRecord, StaffRecord } from './db';

/** Sample data for the mock backend. Categories come from PRD section 5. */
export const SEED_TAXONOMY = [
  {
    name: 'Entrepreneurship',
    icon: 'rocket',
    description: 'Starting and shaping a new business.',
    children: ['Idea validation', 'Business models', 'Startup execution']
  },
  {
    // Innovation is left out on purpose: creating it is part of the PRD's acceptance scenario
    name: 'Business strategy',
    icon: 'chess',
    description: 'Choosing where to compete and how to win.',
    children: ['Competitive advantage', 'Positioning']
  },
  {
    name: 'Marketing & sales',
    icon: 'megaphone',
    description: 'Finding customers and earning their trust.',
    children: ['Branding', 'Acquisition', 'Sales systems']
  },
  {
    name: 'Finance',
    icon: 'coins',
    description: 'Understanding money in a business.',
    children: ['Cash flow', 'Pricing', 'Financial literacy']
  },
  {
    name: 'Leadership & management',
    icon: 'teams',
    description: 'Building teams that work well together.',
    children: ['Teams', 'Culture', 'Decision-making']
  },
  {
    name: 'Productivity & mindset',
    icon: 'brain',
    description: 'Working with focus and lasting habits.',
    children: ['Habits', 'Focus', 'Personal growth']
  },
  {
    name: 'Product & technology',
    icon: 'bulb',
    description: 'Discovering and building what people need.',
    children: ['Product discovery', 'AI', 'Digital business']
  }
];

export const SEED_TAGS = [
  'customer discovery',
  'value innovation',
  'lean experiments',
  'unit economics',
  'storytelling',
  'delegation',
  'deep focus',
  'network effects',
  'negotiation',
  'feedback'
];

/** Invented people on a reserved domain. */
export const SEED_STAFF: Omit<StaffRecord, 'lastActiveAt'>[] = [
  {
    id: 'staff_admin',
    name: 'Sana Malik',
    email: 'sana@example.com',
    role: 'SUPER_ADMIN',
    status: 'ACTIVE'
  },
  {
    id: 'staff_editor',
    name: 'Omar Reyes',
    email: 'omar@example.com',
    role: 'CONTENT_EDITOR',
    status: 'ACTIVE'
  },
  {
    id: 'staff_designer',
    name: 'Lena Fischer',
    email: 'lena@example.com',
    role: 'DESIGNER',
    status: 'ACTIVE'
  },
  {
    id: 'staff_editor_2',
    name: 'Priya Nair',
    email: 'priya@example.com',
    role: 'CONTENT_EDITOR',
    status: 'ACTIVE'
  },
  {
    id: 'staff_editor_3',
    name: 'Tom Adeyemi',
    email: 'tom@example.com',
    role: 'CONTENT_EDITOR',
    status: 'DEACTIVATED'
  },
  {
    id: 'staff_invited',
    name: null,
    email: 'noor@example.com',
    role: 'DESIGNER',
    status: 'INVITED'
  }
];

/** Profiles for some of the authors below. The rest start without a bio, as imported ones would. */
export const SEED_AUTHOR_PROFILES: Partial<
  Record<string, Partial<Pick<AuthorRecord, 'bio' | 'websiteUrl'>>>
> = {
  'Eric Ries': { bio: 'Entrepreneur who started the lean startup movement.' },
  'James Clear': {
    bio: 'Writes about habits, decisions and steady improvement.',
    websiteUrl: 'https://jamesclear.com'
  },
  'Cal Newport': {
    bio: 'Computer science professor at Georgetown University who writes about focus and work.',
    websiteUrl: 'https://calnewport.com'
  },
  'Kim Scott': { bio: 'Coaches leaders, after managing teams at Google and Apple.' },
  'Chris Voss': { bio: 'Former FBI hostage negotiator who teaches negotiation.' },
  'Marty Cagan': {
    bio: 'Founder of the Silicon Valley Product Group.',
    websiteUrl: 'https://www.svpg.com'
  },
  'Carol S. Dweck': { bio: 'Psychologist at Stanford University who studies motivation.' }
};

type SeedBook = {
  title: string;
  authors: string[];
  /** Category name. */
  main: string | null;
  also?: string[];
  tags?: string[];
  editor?: string | null;
} & Partial<
  Pick<
    BookRecord,
    | 'subtitle'
    | 'edition'
    | 'isbn'
    | 'description'
    | 'difficulty'
    | 'audience'
    | 'readingMinutes'
    | 'status'
    | 'intake'
    | 'hasEvidence'
    | 'hasRights'
  >
>;

const READY = { hasEvidence: true, hasRights: true };

/** Real titles and authors; statuses, rights and reading times are sample values. */
export const SEED_BOOKS: SeedBook[] = [
  {
    ...READY,
    title: 'The Lean Startup',
    subtitle: 'How constant innovation creates radically successful businesses',
    authors: ['Eric Ries'],
    isbn: '9780307887894',
    description:
      'Test ideas quickly, measure what customers do and change course before money runs out.',
    main: 'Idea validation',
    also: ['Product discovery'],
    tags: ['lean experiments', 'customer discovery'],
    status: 'PUBLISHED',
    difficulty: 'BEGINNER',
    audience: 'First-time founders',
    readingMinutes: 420
  },
  {
    ...READY,
    title: 'Zero to One',
    authors: ['Peter Thiel', 'Blake Masters'],
    isbn: '9780804139298',
    main: 'Competitive advantage',
    also: ['Entrepreneurship'],
    tags: ['network effects'],
    status: 'PUBLISHED',
    difficulty: 'INTERMEDIATE',
    readingMinutes: 260
  },
  {
    ...READY,
    title: 'Atomic Habits',
    authors: ['James Clear'],
    isbn: '9780735211292',
    main: 'Habits',
    tags: ['deep focus'],
    status: 'PUBLISHED',
    difficulty: 'BEGINNER',
    readingMinutes: 330
  },
  {
    ...READY,
    title: 'Deep Work',
    subtitle: 'Rules for focused success in a distracted world',
    authors: ['Cal Newport'],
    isbn: '9781455586691',
    main: 'Focus',
    tags: ['deep focus'],
    status: 'APPROVED',
    difficulty: 'INTERMEDIATE',
    readingMinutes: 350
  },
  {
    ...READY,
    title: 'The Mom Test',
    authors: ['Rob Fitzpatrick'],
    main: 'Idea validation',
    tags: ['customer discovery', 'feedback'],
    status: 'IN_REVIEW',
    difficulty: 'BEGINNER',
    readingMinutes: 150
  },
  {
    ...READY,
    title: 'Business Model Generation',
    authors: ['Alexander Osterwalder', 'Yves Pigneur'],
    main: 'Business models',
    tags: ['value innovation'],
    status: 'IN_REVIEW',
    editor: 'staff_editor_2'
  },
  {
    ...READY,
    title: 'Profit First',
    authors: ['Mike Michalowicz'],
    main: 'Cash flow',
    tags: ['unit economics'],
    status: 'GENERATING',
    editor: 'staff_editor_2'
  },
  {
    title: 'Building a StoryBrand',
    authors: ['Donald Miller'],
    main: 'Branding',
    tags: ['storytelling'],
    hasEvidence: true
  },
  {
    title: 'Traction',
    subtitle: 'How any startup can achieve explosive customer growth',
    authors: ['Gabriel Weinberg', 'Justin Mares'],
    main: 'Acquisition',
    tags: ['lean experiments'],
    hasEvidence: true,
    editor: 'staff_editor_2'
  },
  {
    title: 'Traction',
    subtitle: 'Get a grip on your business',
    authors: ['Gino Wickman'],
    main: 'Startup execution',
    tags: ['delegation'],
    intake: 'TITLE_AUTHOR'
  },
  {
    title: 'Never Split the Difference',
    authors: ['Chris Voss', 'Tahl Raz'],
    main: 'Sales systems',
    tags: ['negotiation'],
    intake: 'SUMMARY',
    hasEvidence: true
  },
  {
    ...READY,
    title: 'Radical Candor',
    authors: ['Kim Scott'],
    main: 'Teams',
    also: ['Culture'],
    tags: ['feedback'],
    editor: 'staff_editor_2'
  },
  {
    title: 'The Hard Thing About Hard Things',
    authors: ['Ben Horowitz'],
    main: 'Decision-making',
    tags: ['delegation'],
    intake: 'TITLE_AUTHOR'
  },
  {
    title: 'Good Strategy Bad Strategy',
    authors: ['Richard Rumelt'],
    main: 'Business strategy',
    intake: 'RESEARCH'
  },
  {
    title: 'Obviously Awesome',
    authors: ['April Dunford'],
    main: 'Positioning',
    tags: ['storytelling'],
    hasEvidence: true
  },
  {
    title: 'Inspired',
    subtitle: 'How to create tech products customers love',
    authors: ['Marty Cagan'],
    edition: '2nd edition',
    main: 'Product discovery',
    tags: ['customer discovery'],
    hasEvidence: true
  },
  {
    title: 'The E-Myth Revisited',
    authors: ['Michael E. Gerber'],
    main: null,
    intake: 'TITLE_AUTHOR',
    editor: null
  },
  {
    title: 'Financial Intelligence for Entrepreneurs',
    authors: ['Karen Berman', 'Joe Knight'],
    main: 'Financial literacy',
    tags: ['unit economics'],
    intake: 'SUMMARY',
    editor: null
  },
  {
    title: 'Mindset',
    subtitle: 'The new psychology of success',
    authors: ['Carol S. Dweck'],
    main: 'Personal growth',
    status: 'ARCHIVED',
    hasEvidence: true
  },
  {
    title: 'Influence',
    subtitle: 'The psychology of persuasion',
    authors: ['Robert B. Cialdini'],
    edition: 'New and expanded',
    main: 'Marketing & sales',
    tags: ['negotiation'],
    hasEvidence: true
  }
];

/** What staff already heard about before this session. Billing adds its own as it runs. */
export const SEED_NOTIFICATIONS: (Omit<NotificationRecord, 'id' | 'createdAt'> & {
  hours: number;
})[] = [
  {
    staffId: 'staff_admin',
    topic: 'BILLING',
    title: 'INV-0001 was paid',
    body: 'Ines Moreau paid $250.00 online',
    href: '/dashboard/invoices/inv_1',
    isRead: true,
    hours: 40 * 24
  },
  {
    staffId: 'staff_admin',
    topic: 'TEAM',
    title: 'Priya Nair joined the team',
    body: 'They accepted their invite and can sign in.',
    href: '/dashboard/team',
    isRead: true,
    hours: 75
  },
  {
    staffId: 'staff_editor',
    topic: 'BOOKS',
    title: 'Zero to One was assigned to you',
    body: 'Sana Malik asked you to work on this book.',
    href: '/dashboard/books/book_2',
    isRead: true,
    hours: 50
  },
  {
    staffId: 'staff_editor',
    topic: 'BOOKS',
    title: 'Atomic Habits was assigned to you',
    body: 'Sana Malik asked you to work on this book.',
    href: '/dashboard/books/book_3',
    isRead: false,
    hours: 3
  }
];
