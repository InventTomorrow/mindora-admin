import * as z from 'zod';
import { contrast, gradientContrast } from '@/lib/contrast';

/**
 * What the mobile app accepts as a published visual summary. The app draws nothing else, so a
 * draft has to pass this before it can go out. `card-fixtures.json` is the app's own copy: the
 * test beside this file fails when the two drift apart.
 */
export const CARD_TYPES = [
  'hook',
  'concept',
  'comparison',
  'mindset_shift',
  'framework',
  'process',
  'case_study',
  'data_insight',
  'scenario',
  'quiz',
  'reflection',
  'action_plan',
  'recap'
] as const;
export type CardType = (typeof CARD_TYPES)[number];

/** The app's layout for each type. A new layout needs a new app version first. */
export const TEMPLATES = {
  hook: 'hero_v1',
  concept: 'concept_v1',
  comparison: 'comparison_v1',
  mindset_shift: 'comparison_v1',
  framework: 'framework_v1',
  process: 'process_v1',
  case_study: 'case_study_v1',
  data_insight: 'chart_v1',
  scenario: 'quiz_v1',
  quiz: 'quiz_v1',
  reflection: 'reflection_v1',
  action_plan: 'checklist_v1',
  recap: 'recap_v1'
} as const satisfies Record<CardType, string>;

/** How many entries each list on a card can hold. */
export const LIST_LIMITS = {
  comparison: { min: 2, max: 2 },
  mindset_shift: { min: 2, max: 2 },
  framework: { min: 2, max: 6 },
  process: { min: 2, max: 8 },
  data_insight: { min: 1, max: 8 },
  options: { min: 2, max: 5 },
  reflection: { min: 1, max: 5 },
  action_plan: { min: 1, max: 8 },
  recap: { min: 1, max: 8 }
} as const;

export const ANIMATIONS = ['none', 'fade', 'rise'] as const;
export type Animation = (typeof ANIMATIONS)[number];

// No credentials or backslashes before the path, so the host is the one it appears to be
export const IMAGE_URL = /^https:\/\/[^\s@/?#\\]+([/?#]\S*)?$/i;
const HEX = /^#[0-9a-f]{6}$/i;

export const MAX_CHAPTER_DETAILS = 12000;
export const CHAPTER_TEXT_STYLES = ['regular', 'bold', 'italic', 'bold-italic'] as const;
export const CHAPTER_FONTS = [
  'inter',
  'lora',
  'jetbrains-mono',
  'source-sans-3',
  'libre-baskerville',
  'atkinson-hyperlegible'
] as const;
export const CHAPTER_GRADIENT_DIRECTIONS = ['vertical', 'horizontal'] as const;
const chapterColor = z.string().regex(HEX, 'Use a color like #1A2B3C');

export const chapterStyleSchema = z
  .object({
    fontStyle: z.enum(CHAPTER_TEXT_STYLES),
    fontFamily: z.enum(CHAPTER_FONTS).optional(),
    fontSize: z.int().min(14).max(28),
    foreground: chapterColor,
    background: chapterColor,
    gradient: z
      .object({
        end: chapterColor,
        direction: z.enum(CHAPTER_GRADIENT_DIRECTIONS),
        angle: z.int().min(0).max(360).optional(),
        balance: z.int().min(10).max(90).optional()
      })
      .optional()
  })
  .refine(
    ({ foreground, background, gradient }) =>
      gradient
        ? gradientContrast(foreground, background, gradient.end) >= 4.5
        : contrast(foreground, background) >= 4.5,
    {
      path: ['foreground'],
      message: 'Choose a text color with enough contrast across the card'
    }
  );
export type ChapterStyle = z.infer<typeof chapterStyleSchema>;

const filled = (message: string) => z.string().trim().min(1, message);
const optional = filled('Remove the empty text').optional();

const list = <T extends z.ZodType>(
  entry: T,
  { min, max }: { min: number; max: number },
  name: string
) =>
  z
    .array(entry)
    .min(min, `Add at least ${min} ${min === 1 ? name : `${name}s`}`)
    .max(max, `Use ${max} ${name}s or fewer`);

const items = (limits: { min: number; max: number }, name: string) =>
  list(z.object({ label: filled(`Name every ${name}`), body: optional }), limits, name);

const visual = z
  .union([
    z.object({
      type: z.literal('image'),
      url: z.string().regex(IMAGE_URL, 'The image needs a full https:// address'),
      altText: filled('Describe the image for people who can’t see it'),
      placement: z.enum(['top', 'bottom'])
    }),
    // Drawn by the app from the card's own content
    z.object({ type: z.literal('native_diagram'), altText: filled('Describe the diagram') })
  ])
  .nullable();

const card = <T extends CardType, C extends z.ZodRawShape>(type: T, content: C) =>
  z.object({
    id: filled('The card needs an ID'),
    type: z.literal(type),
    templateId: z.literal(TEMPLATES[type]),
    position: z.int().min(1),
    content: z.object({
      eyebrow: optional,
      headline: filled('Add a headline'),
      body: optional,
      ...content
    }),
    visual,
    animation: z.enum(ANIMATIONS),
    chapterStyle: chapterStyleSchema.optional(),
    estimatedSeconds: z.int().min(1)
  });

const question = {
  options: list(filled('Fill in every answer'), LIST_LIMITS.options, 'answer').refine(
    (options) => new Set(options).size === options.length,
    'Make every answer different'
  ),
  correctIndex: z.int('Mark the correct answer').min(0, 'Mark the correct answer'),
  feedback: filled('Explain the correct answer')
};

export const cardSchema = z
  .discriminatedUnion('type', [
    card('hook', {}),
    card('concept', {}),
    card('comparison', { items: items(LIST_LIMITS.comparison, 'side') }),
    card('mindset_shift', { items: items(LIST_LIMITS.mindset_shift, 'side') }),
    card('framework', { items: items(LIST_LIMITS.framework, 'part') }),
    card('process', { items: items(LIST_LIMITS.process, 'step') }),
    card('case_study', { body: filled('Tell the story'), verified: z.boolean() }),
    card('data_insight', {
      unit: z.string(),
      points: list(
        z.object({
          label: filled('Name every value'),
          value: z.number('Give every bar a number')
        }),
        LIST_LIMITS.data_insight,
        'value'
      ),
      source: filled('Say where the numbers come from')
    }),
    card('scenario', question),
    card('quiz', question),
    card('reflection', {
      prompts: list(filled('Fill in every question'), LIST_LIMITS.reflection, 'question')
    }),
    card('action_plan', {
      tasks: list(filled('Fill in every task'), LIST_LIMITS.action_plan, 'task')
    }),
    card('recap', {
      takeaways: list(filled('Fill in every takeaway'), LIST_LIMITS.recap, 'takeaway')
    })
  ])
  .refine(
    ({ content }) => !('options' in content) || content.correctIndex < content.options.length,
    { message: 'Mark the correct answer', path: ['content', 'correctIndex'] }
  )
  .refine(
    (card) =>
      !card.chapterStyle ||
      (card.type === 'concept' &&
        !!card.content.body &&
        card.content.body.length <= MAX_CHAPTER_DETAILS),
    { path: ['content', 'body'], message: 'Add chapter details before publishing' }
  );
export type ReleaseCard = z.infer<typeof cardSchema>;

const color = z.string().regex(HEX, 'Use a colour like #1A2B3C');

export const themeFields = {
  background: color,
  foreground: color,
  accent: color,
  accentForeground: color,
  radius: z.number().min(0).max(32),
  typeScale: z.number().min(0.85).max(1.25),
  spacing: z.number().min(8).max(24)
};

/** The app ignores a theme whose text is hard to read and uses its own colours instead. */
export const themeSchema = z
  .object({ id: filled('The theme needs an ID'), ...themeFields })
  .refine((theme) => contrast(theme.foreground, theme.background) >= 4.5, {
    message: 'Make the text stand out more from the background',
    path: ['foreground']
  })
  .refine((theme) => contrast(theme.accentForeground, theme.accent) >= 4.5, {
    message: 'Make the text on the accent colour stand out more',
    path: ['accentForeground']
  });

export const releaseSchema = z.object({
  id: filled('Missing ID'),
  releaseId: filled('Missing release ID'),
  version: z.int().min(1),
  schemaVersion: z.literal('1.0'),
  bookId: filled('Missing book'),
  title: filled('Missing title'),
  locale: filled('Missing language'),
  estimatedSeconds: z.int().min(1),
  theme: themeSchema,
  cards: z
    .array(cardSchema)
    .min(1, 'Add at least one card')
    .refine(
      (cards) => new Set(cards.map(({ id }) => id)).size === cards.length,
      'Two cards share an ID'
    )
});
