'use client';

import { bookPath } from '@/lib/catalog-paths';

import { hashKey, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useEffectEvent, useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { Spinner } from '@/components/ui/spinner';
import { UnsavedChangesWarning } from '@/components/unsaved-changes/store';
import { useCan } from '@/features/auth/components/user-provider';
import {
  experienceDraftSchema,
  type ExperienceDraft
} from '@/features/experiences/contract/card-draft';
import { PhonePreview } from '@/features/experiences/renderer/phone-preview';
import { fromEditor, toEditor } from '@/features/experiences/studio/adapter';
import { useBreadcrumbTitle } from '@/hooks/use-breadcrumbs';
import { getErrorMessage, hasErrorCode } from '@/lib/api-error';
import { contentQueries } from '../api/queries';
import type { ContentSection } from '../api/types';
import { useContentAccess } from '../hooks/use-content-access';
import { useSaveSection } from '../hooks/use-section';
import { SectionConflictDialog } from './section-conflict-dialog';

// The editor is the heaviest thing in the admin, and only this page uses it
const CardStudio = dynamic(
  () => import('@/features/experiences/studio/card-studio').then((module) => module.CardStudio),
  {
    ssr: false,
    loading: () => (
      <div role='status' className='flex flex-1 items-center justify-center gap-2 text-sm'>
        <Spinner /> Opening the card studio
      </div>
    )
  }
);

type Section = ContentSection<'visual-summary'>;

/** Through the editor and back, so two drafts that say the same compare equal. */
const hashDraft = (draft: ExperienceDraft) => hashKey([fromEditor(toEditor(draft, true))]);

/** The first thing the server would refuse, said about the card it's on. */
function findSaveProblem(draft: ExperienceDraft) {
  const result = experienceDraftSchema.safeParse(draft);
  if (result.success) return null;
  const { path, message } = result.error.issues[0];
  return path[0] === 'cards' && typeof path[1] === 'number'
    ? `Card ${path[1] + 1}: ${message}`
    : message;
}

export function StudioView({ bookId, startAt }: { bookId: string; startAt?: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId, 'visuals.design');
  const { data: section } = useSuspenseQuery(contentQueries.section(bookId, 'visual-summary'));
  const back = bookPath(book) + '/chapters-summary';
  useBreadcrumbTitle(book.title);

  if (!canEdit) {
    return (
      <div className='flex flex-col items-start gap-4 p-4 md:p-6'>
        <Alert>
          <Icons.lock />
          <AlertTitle>{lockedReason}</AlertTitle>
        </Alert>
        <Link href={back} className={buttonVariants({ variant: 'outline' })}>
          Back to the visual summary
        </Link>
      </div>
    );
  }
  return (
    <Studio bookId={bookId} title={book.title} back={back} section={section} startAt={startAt} />
  );
}

function Studio({
  bookId,
  title,
  back,
  section,
  startAt
}: {
  bookId: string;
  title: string;
  back: string;
  section: Section;
  startAt?: string;
}) {
  const queryClient = useQueryClient();
  const canEditCopy = useCan('books.manage');
  // The saved version being edited. A background refresh must not move it while there are edits
  const [base, setBase] = useState(section);
  const [draft, setDraft] = useState(section.value);
  // Puck reads its draft once, so showing another one means starting it again
  const [loaded, setLoaded] = useState({ id: 0, value: section.value });
  const [theirs, setTheirs] = useState<Section | null>(null);
  const mutation = useSaveSection(bookId, 'visual-summary');
  const savedHash = useMemo(() => hashDraft(base.value), [base]);
  const draftHash = useMemo(() => hashDraft(draft), [draft]);
  const isDirty = draftHash !== savedHash;

  function adopt(next: Section) {
    setBase(next);
    setDraft(next.value);
    setLoaded(({ id }) => ({ id: id + 1, value: next.value }));
    setTheirs(null);
  }

  async function save(revision = base.revision) {
    if (mutation.isPending) return;
    const problem = findSaveProblem(draft);
    if (problem) {
      toast.error(problem);
      return;
    }
    try {
      // Typing goes on meanwhile, so only what was sent counts as saved
      setBase(await mutation.mutateAsync({ value: draft, revision }));
      setTheirs(null);
      toast.success('Cards saved');
    } catch (error) {
      if (!hasErrorCode(error, 'REVISION_CONFLICT')) {
        toast.error(getErrorMessage(error, 'Couldn’t save. Your changes are still here.'));
        return;
      }
      setTheirs(
        await queryClient.query({
          ...contentQueries.section(bookId, 'visual-summary'),
          staleTime: 0
        })
      );
    }
  }

  // With nothing edited, a newer version from a background refresh can simply replace this one
  useEffect(() => {
    if (section.revision <= base.revision || isDirty || mutation.isPending) return;
    // oxlint-disable-next-line react/set-state-in-effect -- the editor has to start again with it
    adopt(section);
  }, [section, base.revision, isDirty, mutation.isPending]);

  const onSaveKey = useEffectEvent((event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
    event.preventDefault();
    if (isDirty) void save();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onSaveKey(event);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const header = (undo: ReactNode, openCard: number) => (
    <div className='flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-3 py-2'>
      <Link
        href={back}
        aria-label='Back to the visual summary'
        className={buttonVariants({ variant: 'ghost', size: 'icon' })}
      >
        <Icons.chevronLeft />
      </Link>
      <div className='mr-auto min-w-0'>
        <h1 className='truncate font-semibold'>{title}</h1>
        <p role='status' className='text-muted-foreground text-sm'>
          {mutation.isPending ? 'Saving' : isDirty ? 'Unsaved changes' : 'Everything is saved'}
        </p>
      </div>
      <div className='flex items-center gap-1'>{undo}</div>
      {draft.cards.length > 0 && (
        <PhonePreview
          draft={draft}
          startAt={openCard}
          trigger={
            <Button variant='outline'>
              <Icons.mobile /> Preview
            </Button>
          }
        />
      )}
      <LoadingButton
        loading={mutation.isPending}
        loadingLabel='Saving'
        disabled={!isDirty}
        title='Save (Ctrl+S)'
        onClick={() => void save()}
      >
        Save
      </LoadingButton>
    </div>
  );

  return (
    <>
      <UnsavedChangesWarning isDirty={isDirty} />
      <CardStudio
        key={loaded.id}
        draft={loaded.value}
        canEditCopy={canEditCopy}
        startAt={startAt}
        onChange={setDraft}
        header={header}
      />
      {theirs && (
        <SectionConflictDialog
          what='the visual summary'
          theirs={theirs}
          loading={mutation.isPending}
          onKeepEditing={() => setTheirs(null)}
          onUseTheirs={() => adopt(theirs)}
          onSaveMine={() => void save(theirs.revision)}
        />
      )}
    </>
  );
}
