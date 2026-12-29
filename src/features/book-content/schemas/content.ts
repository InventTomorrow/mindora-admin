import * as z from 'zod';
import { experienceDraftSchema } from '@/features/experiences/contract/card-draft';

// Limits are the server's own (book-versions.schemas.ts)
const text = (message: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, message)
    .max(max, `Use ${max.toLocaleString('en')} characters or fewer`);
const id = z.string().min(1).max(80);

/** An unlimited list would be refused whole, so the pages stop adding at these. */
export const MAX_ITEMS = { flashcards: 1000, quiz: 200 } as const;

const uniqueItems = <T extends z.ZodType<{ id: string }>>(item: T, max: number) =>
  z.object({
    items: z
      .array(item)
      .max(max, `Use ${max} or fewer`)
      .refine(
        (items) => new Set(items.map((entry) => entry.id)).size === items.length,
        'Two entries share an ID'
      )
  });

export const MAX_SUMMARY_PARAGRAPHS = 3;
export const MAX_SUMMARY_PARAGRAPH_LENGTH = 4000;

export const summarySchema = z.strictObject({
  paragraphs: z
    .array(text('Enter a paragraph', MAX_SUMMARY_PARAGRAPH_LENGTH))
    .max(MAX_SUMMARY_PARAGRAPHS, 'Use up to three paragraphs')
});

export const flashcardSchema = z.object({
  id,
  front: text('Enter the front of the card', 2000),
  back: text('Enter the back of the card', 5000),
  isActive: z.boolean()
});
export type Flashcard = z.infer<typeof flashcardSchema>;

export const MAX_ANSWERS = 8;

// Every rule is on the whole set, so its message shows under the answers and not beside one of them
export const answersSchema = z
  .object({
    options: z.array(z.string().trim().max(1000)).max(MAX_ANSWERS),
    /** -1 until someone marks the correct answer. */
    correctIndex: z.int()
  })
  .refine(({ options }) => options.length >= 2, 'Add at least two answers')
  .refine(({ options }) => options.every(Boolean), 'Fill in every answer, or remove the empty ones')
  .refine(
    ({ options }) => new Set(options.filter(Boolean)).size === options.filter(Boolean).length,
    'Make every answer different'
  )
  .refine(
    ({ options, correctIndex }) => correctIndex >= 0 && correctIndex < options.length,
    'Mark the correct answer'
  );
export type Answers = z.infer<typeof answersSchema>;

export const quizQuestionSchema = z.object({
  id,
  question: text('Enter the question', 2000),
  answers: answersSchema,
  explanation: text('Explain the correct answer', 5000),
  isActive: z.boolean()
});
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

/** Empty lines are dropped, so nobody has to tidy up before saving. */
const lines = z
  .array(z.string().trim().max(500, 'Use 500 characters or fewer'))
  .max(100, 'Use 100 or fewer')
  .transform((items) => items.filter(Boolean));

export const aboutSchema = z.object({
  introduction: z.string().trim().max(10_000, 'Use 10,000 characters or fewer'),
  mainIdeas: lines,
  learnings: lines,
  audience: z.string().trim().max(5000, 'Use 5,000 characters or fewer')
});
export type About = z.infer<typeof aboutSchema>;

/** Each part of a book's content is saved by itself, so people can work on different parts. */
export const SECTION_SCHEMAS = {
  'visual-summary': experienceDraftSchema,
  summary: summarySchema,
  flashcards: uniqueItems(flashcardSchema, MAX_ITEMS.flashcards),
  quiz: uniqueItems(quizQuestionSchema, MAX_ITEMS.quiz),
  about: aboutSchema
} as const;

export type SectionName = keyof typeof SECTION_SCHEMAS;
export type SectionValues = { [S in SectionName]: z.infer<(typeof SECTION_SCHEMAS)[S]> };
