'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { bookQueries } from '@/features/books/api/queries';
import { ApiError, hasErrorCode } from '@/lib/api-error';
import { contentQueries } from '../api/queries';
import { saveSection } from '../api/service';
import type {
  Flashcard,
  QuizQuestion,
  SectionName,
  SectionValues,
  SummaryPoint
} from '../schemas/content';

/** Saves one part of a book, and reloads it when someone else saved it first. */
export function useSaveSection<S extends SectionName>(bookId: string, section: S) {
  const queryClient = useQueryClient();
  const query = contentQueries.section(bookId, section);
  return useMutation({
    mutationFn: (input: { value: SectionValues[S]; revision: number }) =>
      saveSection(bookId, section, input),
    onSuccess: (saved) => queryClient.setQueryData(query.queryKey, saved),
    onError: (error) =>
      hasErrorCode(error, 'REVISION_CONFLICT')
        ? queryClient.invalidateQueries({ queryKey: query.queryKey })
        : undefined,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: contentQueries.overview(bookId).queryKey });
      // Section saves only change the timestamp and editor on the book detail.
      void queryClient.invalidateQueries({ queryKey: [...bookQueries.all(), 'list'] });
      void queryClient.invalidateQueries({
        queryKey: bookQueries.detail(bookId).queryKey,
        refetchType: 'none'
      });
    }
  });
}

type ItemTypes = { summary: SummaryPoint; flashcards: Flashcard; quiz: QuizQuestion };

/** The parts that are lists. Every change is saved at once and shown before the server answers. */
export function useSectionItems<S extends keyof ItemTypes>(bookId: string, section: S) {
  const { data } = useSuspenseQuery(contentQueries.section(bookId, section));
  const save = useSaveSection(bookId, section);
  // TypeScript can't tell that `SectionValues[S]` holds `ItemTypes[S]`
  const read = (value: SectionValues[S]) => (value as { items: ItemTypes[S][] }).items;

  return {
    section: data,
    items: save.isPending ? read(save.variables.value) : read(data.value),
    isSaving: save.isPending,
    saveItems: async (items: ItemTypes[S][]) => {
      try {
        await save.mutateAsync({
          value: { items } as unknown as SectionValues[S],
          revision: data.revision
        });
      } catch (error) {
        if (!hasErrorCode(error, 'REVISION_CONFLICT')) throw error;
        throw new ApiError({
          code: error.code,
          statusCode: error.status,
          message:
            'Someone else changed this while you were working. Their version is here now, so try again.'
        });
      }
    }
  };
}

/** Puts an edited item back in its place, or adds it at the end. */
export const putItem = <T extends { id: string }>(items: T[], item: T) =>
  items.some(({ id }) => id === item.id)
    ? items.map((current) => (current.id === item.id ? item : current))
    : [...items, item];

export const newItemId = () => crypto.randomUUID();
