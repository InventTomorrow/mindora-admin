'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { LoadingButton } from '@/components/ui/loading-button';
import { getErrorMessage } from '@/lib/api-error';
import { bookMutations } from '../api/queries';
import type { TaxonomySuggestion } from '../api/types';

type Option = { value: string; label: string };

/** Proposes a category and tags. Nothing changes until the person accepts, then saves. */
export function TaxonomySuggestionPanel({
  bookId,
  categoryOptions,
  tagOptions,
  onUse
}: {
  bookId: string;
  categoryOptions: Option[];
  tagOptions: Option[];
  onUse: (suggestion: TaxonomySuggestion) => void;
}) {
  const { mutate, data, reset, isPending } = useMutation({
    ...bookMutations.suggestTaxonomy(),
    onError: (error) => toast.error(getErrorMessage(error, 'Couldn’t get a suggestion. Try again.'))
  });

  if (!data) {
    return (
      <div>
        <LoadingButton
          type='button'
          variant='outline'
          loading={isPending}
          loadingLabel='Getting a suggestion'
          onClick={() => mutate(bookId)}
        >
          <Icons.sparkles /> Suggest a category and tags
        </LoadingButton>
      </div>
    );
  }

  const category = categoryOptions.find((option) => option.value === data.primaryCategoryId);
  const tags = tagOptions.filter((option) => data.tagIds.includes(option.value));

  return (
    <div role='status' className='bg-muted flex flex-col gap-3 rounded-lg p-4 text-sm'>
      <div className='flex flex-wrap items-center gap-2'>
        <h3 className='font-semibold'>Suggestion</h3>
        {data.placeholder && <Badge variant='outline'>Placeholder</Badge>}
      </div>
      {data.placeholder && (
        <p className='text-muted-foreground'>
          The AI isn’t connected yet, so this is sample output and not based on the book.
        </p>
      )}
      <dl className='grid grid-cols-[auto_1fr] gap-x-4 gap-y-1'>
        <dt className='text-muted-foreground'>Main category</dt>
        <dd>{category?.label ?? 'None'}</dd>
        <dt className='text-muted-foreground'>Tags to add</dt>
        <dd>{tags.map((tag) => tag.label).join(', ') || 'None'}</dd>
      </dl>
      <div className='flex flex-wrap gap-2'>
        <Button
          type='button'
          onClick={() => {
            onUse(data);
            reset();
          }}
        >
          Use suggestion
        </Button>
        <Button type='button' variant='ghost' onClick={() => reset()}>
          Dismiss
        </Button>
      </div>
    </div>
  );
}
