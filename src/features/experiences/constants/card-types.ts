import type { Icons } from '@/components/icons';
import type { CardType } from '../contract/card-contract';
import type { CardDraft } from '../contract/card-draft';

/** In the order a visual summary usually runs. */
export const CARD_TYPE_INFO: Record<
  CardType,
  { label: string; hint: string; icon: keyof typeof Icons }
> = {
  hook: { label: 'Hook', hint: 'One bold line that opens the summary', icon: 'sparkles' },
  concept: { label: 'Concept', hint: 'One idea, explained simply', icon: 'bulb' },
  comparison: { label: 'Comparison', hint: 'Two things side by side', icon: 'compare' },
  mindset_shift: { label: 'Mindset shift', hint: 'The old view and the new one', icon: 'renew' },
  framework: { label: 'Framework', hint: 'A model made of 2 to 6 parts', icon: 'categories' },
  process: { label: 'Process', hint: 'Numbered steps, in order', icon: 'listNumbers' },
  case_study: { label: 'Case study', hint: 'A real or imagined example', icon: 'page' },
  data_insight: { label: 'Data insight', hint: 'A small bar chart with its source', icon: 'chart' },
  scenario: { label: 'Scenario', hint: 'What would you do? Pick an answer', icon: 'chess' },
  quiz: { label: 'Quiz', hint: 'One question to check understanding', icon: 'help' },
  reflection: { label: 'Reflection', hint: 'Questions readers ask themselves', icon: 'brain' },
  action_plan: { label: 'Action plan', hint: 'Tasks readers can tick off', icon: 'listCheck' },
  recap: { label: 'Recap', hint: 'The takeaways, numbered', icon: 'checks' }
};

const emptyItems = (count: number) =>
  Array.from({ length: count }, () => ({ label: '', body: '' }));
const question = () => ({ options: ['', ''], correctIndex: -1, feedback: '' });

const EMPTY_CONTENT: Record<CardType, () => object> = {
  hook: () => ({}),
  concept: () => ({}),
  comparison: () => ({ items: emptyItems(2) }),
  mindset_shift: () => ({ items: emptyItems(2) }),
  framework: () => ({ items: emptyItems(3) }),
  process: () => ({ items: emptyItems(3) }),
  case_study: () => ({ verified: false }),
  data_insight: () => ({
    unit: '%',
    points: [
      { label: '', value: null },
      { label: '', value: null }
    ],
    source: ''
  }),
  scenario: question,
  quiz: question,
  reflection: () => ({ prompts: ['', ''] }),
  action_plan: () => ({ tasks: ['', ''] }),
  recap: () => ({ takeaways: ['', '', ''] })
};

/** A new card with everything still to write. */
export const createCard = (type: CardType, id: string) =>
  ({
    id,
    type,
    content: { eyebrow: '', headline: '', body: '', ...EMPTY_CONTENT[type]() },
    visual: null,
    animation: 'fade'
  }) as CardDraft;
