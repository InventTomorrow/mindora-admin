'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { bookQueries } from '@/features/books/api/queries';
import { ApiError, getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { contentQueries } from '../api/queries';
import { saveSection } from '../api/service';
import type { Flashcard, QuizQuestion, SectionName, SectionValues } from '../schemas/content';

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
      void queryClient.invalidateQueries({ queryKey: [...bookQueries.all(), 'list'] });
      // Publishing uses the latest saved version, including drafts copied from a release.
      return queryClient.invalidateQueries({ queryKey: bookQueries.detail(bookId).queryKey });
    }
  });
}

type ItemTypes = { flashcards: Flashcard; quiz: QuizQuestion };

/** List actions stay local until Save changes, Save draft, or an item save commits them. */
export function useListDraft<T>(
  saved: T[],
  revision: number,
  write: (items: T[], revision: number) => Promise<void>
) {
  const [draft, setDraft] = useState<{ items: T[]; revision: number } | null>(null);
  return {
    items: draft?.items ?? saved,
    dirty: draft !== null,
    stage: async (items: T[]) => setDraft({ items, revision: draft?.revision ?? revision }),
    discard: () => setDraft(null),
    save: async (items?: T[]) => {
      const next = items ?? draft?.items;
      if (!next) return;
      await write(next, draft?.revision ?? revision);
      setDraft(null);
    }
  };
}

export function saveListDraft(save: () => Promise<void>) {
  void save().then(
    () => toast.success('Changes saved'),
    (error: unknown) =>
      toast.error(getErrorMessage(error, 'Couldn’t save your changes. Try again.'))
  );
}

export function useSectionItems<S extends keyof ItemTypes>(bookId: string, section: S) {
  const { data } = useSuspenseQuery(contentQueries.section(bookId, section));
  const save = useSaveSection(bookId, section);
  // TypeScript can't tell that `SectionValues[S]` holds `ItemTypes[S]`
  const read = (value: SectionValues[S]) => (value as { items: ItemTypes[S][] }).items;
  const draft = useListDraft(read(data.value), data.revision, async (items, revision) => {
    try {
      await save.mutateAsync({
        value: { items } as unknown as SectionValues[S],
        revision
      });
    } catch (error) {
      if (!hasErrorCode(error, 'REVISION_CONFLICT')) throw error;
      throw new ApiError({
        code: error.code,
        statusCode: error.status,
        message:
          'Someone else saved this tab first. Discard your changes to load their version, then try again.'
      });
    }
  });
  return { section: data, isSaving: save.isPending, ...draft };
}

/** Puts an edited item back in its place, or adds it at the end. */
export const putItem = <T extends { id: string }>(items: T[], item: T) =>
  items.some(({ id }) => id === item.id)
    ? items.map((current) => (current.id === item.id ? item : current))
    : [...items, item];

export const newItemId = () => crypto.randomUUID();
