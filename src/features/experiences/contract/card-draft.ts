import * as z from 'zod';
import {
  ANIMATIONS,
  chapterStyleSchema,
  LIST_LIMITS,
  MAX_CHAPTER_DETAILS,
  themeFields,
  type CardType
} from './card-contract';

/**
 * A visual summary while people are still working on it: the same shape as a release, but text can
 * be missing. Limits keep copy short enough for a phone.
 */
const text = (max: number) => z.string().max(max, `Keep this under ${max} characters`);
const copy = { eyebrow: text(80), headline: text(200), body: text(1000) };
const item = z.object({ label: text(160), body: text(500) });
const lines = (max: number) => z.array(text(300)).max(max, `Use ${max} or fewer`);

const draft = <T extends CardType, C extends z.ZodRawShape>(type: T, content: C) =>
  z.object({
    id: z.string().min(1).max(80),
    type: z.literal(type),
    content: z.object({ ...copy, ...content }),
    visual: z
      .object({ url: text(2000), altText: text(300), placement: z.enum(['top', 'bottom']) })
      .nullable(),
    chapterStyle: chapterStyleSchema.optional(),
    animation: z.enum(ANIMATIONS)
  });

const items = (max: number) => ({ items: z.array(item).max(max, `Use ${max} or fewer`) });
const question = {
  options: lines(LIST_LIMITS.options.max),
  /** -1 until someone marks the correct answer. */
  correctIndex: z.int().min(-1),
  feedback: text(1000)
};

export const cardDraftSchema = z
  .discriminatedUnion('type', [
    draft('hook', {}),
    draft('concept', { body: text(MAX_CHAPTER_DETAILS) }),
    draft('comparison', items(LIST_LIMITS.comparison.max)),
    draft('mindset_shift', items(LIST_LIMITS.mindset_shift.max)),
    draft('framework', items(LIST_LIMITS.framework.max)),
    draft('process', items(LIST_LIMITS.process.max)),
    draft('case_study', { verified: z.boolean() }),
    draft('data_insight', {
      unit: text(20),
      points: z
        .array(z.object({ label: text(160), value: z.number().nullable() }))
        .max(LIST_LIMITS.data_insight.max),
      source: text(300)
    }),
    draft('scenario', question),
    draft('quiz', question),
    draft('reflection', { prompts: lines(LIST_LIMITS.reflection.max) }),
    draft('action_plan', { tasks: lines(LIST_LIMITS.action_plan.max) }),
    draft('recap', { takeaways: lines(LIST_LIMITS.recap.max) })
  ])
  .refine(
    (card) => (card.chapterStyle ? card.type === 'concept' : card.content.body.length <= 1000),
    {
      path: ['content', 'body'],
      message: 'Use 1,000 characters or fewer for a card with the original layout'
    }
  );
export type CardDraft = z.infer<typeof cardDraftSchema>;
export type DraftOf<T extends CardType> = Extract<CardDraft, { type: T }>;

export const themeDraftSchema = z.object(themeFields);
export type CardTheme = z.infer<typeof themeDraftSchema>;

export const MAX_CARDS = 40;

export const experienceDraftSchema = z.object({
  theme: themeDraftSchema,
  cards: z
    .array(cardDraftSchema)
    .max(MAX_CARDS, `Use ${MAX_CARDS} cards or fewer`)
    .refine(
      (cards) => new Set(cards.map(({ id }) => id)).size === cards.length,
      'Two cards share an ID'
    )
});
export type ExperienceDraft = z.infer<typeof experienceDraftSchema>;
