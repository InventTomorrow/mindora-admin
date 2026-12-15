import { createCard } from '@/features/experiences/constants/card-types';
import { CARD_PALETTES, DEFAULT_THEME } from '@/features/experiences/constants/palettes';
import type { CardType } from '@/features/experiences/contract/card-contract';
import type { CardDraft, DraftOf } from '@/features/experiences/contract/card-draft';
import type { SectionName, SectionValues } from '@/features/book-content/schemas/content';
import type { BookContentRecord, ReviewRecord } from './db';

function card<T extends CardType>(
  type: T,
  id: string,
  content: Partial<DraftOf<T>['content']>
): CardDraft {
  const empty = createCard(type, id);
  return { ...empty, content: { ...empty.content, ...content } } as CardDraft;
}

const item = (label: string, body = '') => ({ label, body });

const leanStartupCards: CardDraft[] = [
  card('hook', 'lean_01', {
    eyebrow: 'The big idea',
    headline: 'Find out what works before the money runs out',
    body: 'A startup is an experiment. The team that learns fastest wins.'
  }),
  card('concept', 'lean_02', {
    headline: 'Validated learning',
    body: 'Progress isn’t how much you build. It’s how much you’ve proved about what customers want.'
  }),
  card('comparison', 'lean_03', {
    headline: 'Two ways to start',
    items: [
      item('Plan, then launch', 'Perfect the product for a year, then hope people want it.'),
      item('Launch, then learn', 'Put a small version in front of people and watch what they do.')
    ]
  }),
  card('process', 'lean_04', {
    headline: 'Go round the loop quickly',
    items: [
      item('Build', 'Make the smallest thing that tests your idea.'),
      item('Measure', 'See what people do, not what they say.'),
      item('Learn', 'Keep going, or change course.')
    ]
  }),
  card('data_insight', 'lean_05', {
    eyebrow: 'Dropbox',
    headline: 'A three-minute video tested the idea',
    body: 'People joined the waiting list before the product was ready.',
    unit: 'people',
    points: [
      { label: 'Before the video', value: 5000 },
      { label: 'After the video', value: 75000 }
    ],
    source: 'Eric Ries, The Lean Startup'
  }),
  card('framework', 'lean_06', {
    headline: 'Questions before you build',
    items: [
      item('Value', 'Do people get something out of it once they use it?'),
      item('Growth', 'How will new customers find it?')
    ]
  }),
  card('quiz', 'lean_07', {
    headline: 'What is a minimum viable product for?',
    options: ['Launching cheaply', 'Testing an idea with the least effort', 'Impressing investors'],
    correctIndex: 1,
    feedback:
      'It’s the quickest way round the loop. It can be a video, a page or a service by hand.'
  }),
  card('reflection', 'lean_08', {
    headline: 'Look at your own idea',
    prompts: ['What has to be true for this to work?', 'How could you find out this week?']
  }),
  card('action_plan', 'lean_09', {
    headline: 'This week',
    tasks: ['Write down your riskiest assumption', 'Show five people something they can react to']
  }),
  card('recap', 'lean_10', {
    headline: 'Take this with you',
    takeaways: [
      'Learning is the real progress',
      'Start with the smallest test',
      'Change course when the facts say so'
    ]
  })
];

const CONTENT: Record<string, Partial<SectionValues>> = {
  book_1: {
    'visual-summary': { theme: DEFAULT_THEME, cards: leanStartupCards },
    summary: {
      items: [
        {
          id: 'point_1',
          term: 'Build, measure, learn',
          meaning:
            'Turn an idea into something small, see how people respond, and decide what to do next. The goal is to go round this loop as quickly as you can.'
        },
        {
          id: 'point_2',
          term: 'Minimum viable product',
          meaning: 'The version that teaches you the most about customers for the least effort.'
        },
        {
          id: 'point_3',
          term: 'Pivot or persevere',
          meaning:
            'At regular points, look at the evidence and choose: change the plan while keeping what you’ve learned, or carry on.'
        }
      ]
    },
    flashcards: {
      items: [
        {
          id: 'flash_1',
          front: 'What is validated learning?',
          back: 'Showing, with evidence from real customers, that you’ve learned something true about the business.',
          isActive: true
        },
        {
          id: 'flash_2',
          front: 'What is a pivot?',
          back: 'A planned change of course to test a new idea about the product, strategy or growth.',
          isActive: true
        },
        {
          id: 'flash_3',
          front: 'What is a vanity metric?',
          back: 'A number that looks good but doesn’t help you decide anything, such as total sign-ups.',
          isActive: true
        },
        {
          id: 'flash_4',
          front: 'What are the three engines of growth?',
          back: 'Sticky, viral and paid.',
          isActive: false
        }
      ]
    },
    quiz: {
      items: [
        {
          id: 'quiz_1',
          question: 'What should a startup measure progress by?',
          answers: {
            options: ['Features shipped', 'What it has learned about customers', 'Money raised'],
            correctIndex: 1
          },
          explanation: 'Features and money can grow while nobody wants the product.',
          isActive: true
        },
        {
          id: 'quiz_2',
          question: 'Sign-ups keep rising, but people leave after a day. What do you look at?',
          answers: {
            options: ['The total number of sign-ups', 'How many people from each week stay'],
            correctIndex: 1
          },
          explanation:
            'Following each group separately shows whether the product is getting better.',
          isActive: true
        }
      ]
    },
    about: {
      introduction:
        'Most new products fail because nobody wanted them. Eric Ries shows how to find that out early, with small experiments instead of long plans.',
      mainIdeas: [
        'A startup exists to learn how to build a lasting business',
        'Every plan is a set of guesses to test',
        'Small batches show problems sooner'
      ],
      learnings: [
        'Test an idea in days',
        'Choose numbers that help you decide',
        'Know when to pivot'
      ],
      audience: 'First-time founders, and anyone building something new inside a company.'
    }
  },
  book_3: {
    'visual-summary': {
      theme: CARD_PALETTES[1].theme,
      cards: [
        card('hook', 'habits_01', {
          headline: 'Small habits, big change',
          body: 'Getting 1% better each day adds up.'
        }),
        card('process', 'habits_02', {
          headline: 'Four steps in every habit',
          items: [item('Cue'), item('Craving'), item('Response'), item('Reward')]
        }),
        card('quiz', 'habits_03', { headline: 'Which step starts a habit?' })
      ]
    },
    summary: {
      items: [
        {
          id: 'point_1',
          term: 'Systems over goals',
          meaning: 'Goals set a direction. The things you do every day are what get you there.'
        }
      ]
    }
  }
};

export const createContent = (updatedAt: string) =>
  new Map(
    Object.entries(CONTENT).map(([bookId, sections]) => [
      bookId,
      Object.fromEntries(
        (Object.keys(sections) as SectionName[]).map((name) => [
          name,
          {
            value: sections[name],
            revision: 1,
            updatedAt,
            updatedById: 'staff_editor',
            writtenBy: 'STAFF',
            isPlaceholder: false,
            // The other one is being rewritten after it was published
            approval: bookId === 'book_1' ? { at: updatedAt, byId: 'staff_admin' } : null
          }
        ])
      ) as BookContentRecord
    ])
  );

type SeedReview = [bookId: string, user: number, rating: number, text: string, hidden?: string];
const REVIEWS: SeedReview[] = [
  [
    'book_1',
    1,
    5,
    'The cards made the loop click for me. I finally stopped polishing my landing page.'
  ],
  ['book_1', 2, 4, 'Great summary. I’d like more examples from outside tech.'],
  ['book_1', 4, 5, ''],
  ['book_1', 5, 3, 'Good ideas, but the quiz was too easy.'],
  ['book_1', 8, 1, 'Buy followers cheap, message me for prices!!', 'Advertising'],
  ['book_1', 9, 4, 'Finished it on the train. The action plan is the best part.'],
  ['book_3', 3, 5, 'I come back to the flashcards every week.'],
  ['book_3', 7, 4, ''],
  ['book_3', 11, 2, 'Wanted more depth on breaking habits.'],
  ['book_2', 6, 4, 'Short and sharp.']
];

export const createReviews = (hoursAgo: (hours: number) => string): ReviewRecord[] =>
  REVIEWS.map(([bookId, user, rating, text, hiddenReason = null], i) => ({
    id: `review_${i + 1}`,
    bookId,
    userId: `user_${user}`,
    rating,
    text,
    status: hiddenReason ? 'HIDDEN' : 'VISIBLE',
    hiddenReason,
    createdAt: hoursAgo(6 + i * 31)
  }));
