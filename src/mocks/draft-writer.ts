import type { SectionValues } from '@/features/book-content/schemas/content';
import { createCard } from '@/features/experiences/constants/card-types';
import { CARD_PALETTES } from '@/features/experiences/constants/palettes';
import type { CardType } from '@/features/experiences/contract/card-contract';
import type { CardDraft, DraftOf } from '@/features/experiences/contract/card-draft';

function card<T extends CardType>(
  type: T,
  number: number,
  content: Partial<DraftOf<T>['content']>
): CardDraft {
  const empty = createCard(type, `card_${number}`);
  return { ...empty, content: { ...empty.content, ...content } } as CardDraft;
}

const item = (label: string, body: string) => ({ label, body });

const flash = (number: number, front: string, back: string) => ({
  id: `flash_${number}`,
  front,
  back,
  isActive: true
});

const ask = (
  number: number,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string
) => ({
  id: `quiz_${number}`,
  question,
  answers: { options, correctIndex },
  explanation,
  isActive: true
});

const writeCards = (title: string): CardDraft[] => [
  card('hook', 1, {
    eyebrow: 'The big idea',
    headline: 'Small choices decide where you end up',
    body: `What ${title} is about, in one line.`
  }),
  card('concept', 2, {
    headline: 'Progress is quiet at first',
    body: 'The early work rarely shows. It is still what the later results are built on.'
  }),
  card('mindset_shift', 3, {
    headline: 'Change what you aim at',
    items: [
      item('Before', 'Wait for the one big chance.'),
      item('After', 'Do a small thing today, and again tomorrow.')
    ]
  }),
  card('comparison', 4, {
    headline: 'Two ways to plan',
    items: [
      item('Fixed plan', 'Decide everything first, then follow it.'),
      item('Open plan', 'Decide the next step, look, then decide again.')
    ]
  }),
  card('framework', 5, {
    headline: 'Three parts of a good decision',
    items: [
      item('Purpose', 'What is this for?'),
      item('Evidence', 'What do we already know?'),
      item('Cost', 'What do we give up?')
    ]
  }),
  card('process', 6, {
    headline: 'Try it in three steps',
    items: [
      item('Choose', 'Pick one thing to change.'),
      item('Test', 'Do it for a week.'),
      item('Review', 'Keep it, change it or drop it.')
    ]
  }),
  card('case_study', 7, {
    headline: 'A shop that started small',
    body: 'One owner tried a single new product each month. After a year, four of the twelve had stayed.'
  }),
  card('data_insight', 8, {
    headline: 'Regular beats intense',
    body: 'Made-up numbers, to show the chart.',
    unit: '%',
    points: [
      { label: 'A little every day', value: 78 },
      { label: 'A lot once a week', value: 41 }
    ],
    source: 'Sample data'
  }),
  card('scenario', 9, {
    headline: 'You have one free hour. What do you do?',
    options: ['Plan the whole month', 'Finish one small task', 'Wait for more time'],
    correctIndex: 1,
    feedback: 'A finished small thing tells you more than a plan for a large one.'
  }),
  card('quiz', 10, {
    headline: 'What matters most early on?',
    options: ['Quick results', 'A steady rhythm', 'A perfect plan'],
    correctIndex: 1,
    feedback: 'Results follow the rhythm, usually later than you expect.'
  }),
  card('reflection', 11, {
    headline: 'Look at your own week',
    prompts: ['Which small thing do you keep putting off?', 'What would make it easier?']
  }),
  card('action_plan', 12, {
    headline: 'This week',
    tasks: [
      'Pick one small change',
      'Do it at the same time each day',
      'Write down what you notice'
    ]
  }),
  card('recap', 13, {
    headline: 'Take this with you',
    takeaways: ['Small choices add up', 'Decide one step at a time', 'Review, then keep or change']
  })
];

/**
 * Stands in for the AI: the same sample draft for every book, with the book's title in it. The
 * shapes are real, the words are not about the book.
 */
export function writeDraft(title: string): {
  details: { description: string; audience: string; readingMinutes: number };
  sections: SectionValues;
} {
  return {
    details: {
      description: `Sample description. ${title} argues that small, steady choices matter more than single big ones, and shows how to make them.`,
      audience: 'Sample audience: people starting something new.',
      readingMinutes: 12
    },
    sections: {
      'visual-summary': {
        theme: CARD_PALETTES[title.length % CARD_PALETTES.length].theme,
        cards: writeCards(title)
      },
      summary: {
        items: [
          {
            id: 'point_1',
            term: 'Small choices add up',
            meaning: `Sample text. The main argument of ${title}: what you do often matters more than what you do once.`
          },
          {
            id: 'point_2',
            term: 'Decide one step at a time',
            meaning:
              'Sample text. A short plan that changes with what you learn beats a long one that doesn’t.'
          },
          {
            id: 'point_3',
            term: 'Look back on purpose',
            meaning: 'Sample text. Set a moment to ask what worked, so habits stay useful.'
          }
        ]
      },
      flashcards: {
        items: [
          flash(1, 'What adds up over time?', 'Small choices, made often.'),
          flash(2, 'What are the three parts of a good decision?', 'Purpose, evidence and cost.'),
          flash(3, 'How long should you test a change?', 'About a week, then review it.'),
          flash(4, 'Why is early progress hard to see?', 'The results come later than the work.')
        ]
      },
      quiz: {
        items: [
          ask(
            1,
            `According to ${title}, what has the most effect?`,
            ['One big decision', 'Small choices made often', 'Luck'],
            1,
            'Sample explanation: repeated choices shape the result.'
          ),
          ask(
            2,
            'What comes after testing a change for a week?',
            ['Reviewing it', 'Starting three more', 'Giving up'],
            0,
            'Sample explanation: the review decides whether to keep it.'
          ),
          ask(
            3,
            'Which question belongs to “cost”?',
            ['What is this for?', 'What do we know?', 'What do we give up?'],
            2,
            'Sample explanation: every choice leaves something else undone.'
          )
        ]
      },
      about: {
        introduction: `Sample introduction. ${title} is a short, practical look at how steady work turns into real change.`,
        mainIdeas: [
          'Small choices matter more than big ones',
          'Plans should change with what you learn',
          'Looking back keeps habits useful'
        ],
        learnings: [
          'Choose one change at a time',
          'Test an idea in a week',
          'Review without blame'
        ],
        audience: 'Sample audience: people starting something new, at work or at home.'
      }
    }
  };
}
