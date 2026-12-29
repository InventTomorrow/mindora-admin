'use client';

import { hashKey, useSuspenseQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import * as z from 'zod';
import { Icons } from '@/components/icons';
import { ListEmpty } from '@/components/list-empty';
import { Button } from '@/components/ui/button';
import { FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan } from '@/features/auth/components/user-provider';
import {
  chapterStyleSchema,
  CHAPTER_TEXT_STYLES,
  MAX_CHAPTER_DETAILS,
  type ChapterStyle
} from '@/features/experiences/contract/card-contract';
import {
  MAX_CARDS,
  type CardDraft,
  type CardTheme
} from '@/features/experiences/contract/card-draft';
import { CardThemeContext } from '@/features/experiences/renderer/card-parts';
import { CardView } from '@/features/experiences/renderer/card-view';
import {
  chapterBackground,
  chapterFonts
} from '@/features/experiences/renderer/chapter-appearance';
import { PhonePreview, readingCardFrame } from '@/features/experiences/renderer/phone-preview';
import { ApiError, hasErrorCode } from '@/lib/api-error';
import { focusFirstError } from '@/lib/focus-first-error';
import { useAppForm } from '@/lib/form';
import { cn } from '@/lib/utils';
import { contentQueries } from '../api/queries';
import { useContentAccess } from '../hooks/use-content-access';
import { useItemForm } from '../hooks/use-item-form';
import {
  newItemId,
  putItem,
  saveListDraft,
  useListDraft,
  useSaveSection
} from '../hooks/use-section';
import { ContentList } from './content-list';
import { ItemForm, ItemSheet } from './item-sheet';
import { BookListSave } from './book-tab-save';
import { SectionHeader } from './section-header';

type BackgroundPreset = Pick<ChapterStyle, 'background' | 'foreground' | 'gradient'> & {
  name: string;
};

const solidBackgrounds: BackgroundPreset[] = [
  { name: 'Parchment', background: '#F7F0E3', foreground: '#302519' },
  { name: 'Slate', background: '#172638', foreground: '#F5F7FF' },
  { name: 'Pine', background: '#12362F', foreground: '#F4FAEE' },
  { name: 'Ink', background: '#151420', foreground: '#F4F1FB' },
  { name: 'Porcelain', background: '#F7F9FC', foreground: '#223244' },
  { name: 'Olive', background: '#E5E9D5', foreground: '#293521' },
  { name: 'Clay', background: '#F4DCCF', foreground: '#502D20' },
  { name: 'Berry', background: '#512940', foreground: '#FFF3F9' },
  { name: 'Cobalt', background: '#173D75', foreground: '#F2F7FF' }
];

const gradientBackgrounds: BackgroundPreset[] = [
  {
    name: 'Sundown',
    background: '#4A2551',
    foreground: '#FFF5FA',
    gradient: { end: '#293052', direction: 'vertical' }
  },
  {
    name: 'Deep sea',
    background: '#122D52',
    foreground: '#F5F7FF',
    gradient: { end: '#13454E', direction: 'horizontal' }
  },
  {
    name: 'Morning',
    background: '#FAEACF',
    foreground: '#332419',
    gradient: { end: '#F0DDE7', direction: 'vertical' }
  },
  {
    name: 'Glacier',
    background: '#E5F1FD',
    foreground: '#233755',
    gradient: { end: '#D8F2EE', direction: 'horizontal', angle: 125 }
  },
  {
    name: 'Forest',
    background: '#122D24',
    foreground: '#F1F9EB',
    gradient: { end: '#31452B', direction: 'vertical', angle: 155 }
  },
  {
    name: 'Ember',
    background: '#4F2427',
    foreground: '#FFF4E8',
    gradient: { end: '#63331F', direction: 'horizontal', angle: 115 }
  },
  {
    name: 'Lavender',
    background: '#E6E1FB',
    foreground: '#362958',
    gradient: { end: '#FDE9F6', direction: 'vertical', angle: 145 }
  },
  {
    name: 'Dunes',
    background: '#FAF0D9',
    foreground: '#49321E',
    gradient: { end: '#EAD6B8', direction: 'horizontal', angle: 80 }
  },
  {
    name: 'Midnight',
    background: '#111827',
    foreground: '#F0F4FF',
    gradient: { end: '#282049', direction: 'vertical' }
  }
];

function gradientControls(gradient: NonNullable<ChapterStyle['gradient']>) {
  return {
    ...gradient,
    angle: gradient.angle ?? (gradient.direction === 'horizontal' ? 90 : 180),
    balance: gradient.balance ?? 50
  };
}

const fontStyles: Record<ChapterStyle['fontStyle'], string> = {
  regular: 'Regular',
  bold: 'Bold',
  italic: 'Italic',
  'bold-italic': 'Bold italic'
};

const titleOf = (card: CardDraft) => card.content.headline || 'Untitled chapter';
type Editing = { card: CardDraft | 'new'; appearanceOnly?: boolean };

const conflict = () =>
  new ApiError({
    code: 'REVISION_CONFLICT',
    statusCode: 409,
    message:
      'This card changed while you were editing. Close the sheet and reopen the updated card.'
  });

export function ChapterSummaryView({ bookId }: { bookId: string }) {
  const { book, canEdit, lockedReason } = useContentAccess(bookId, 'visuals.design');
  const canWrite = useCan('books.manage') && canEdit;
  const { data: section } = useSuspenseQuery(contentQueries.section(bookId, 'visual-summary'));
  const mutation = useSaveSection(bookId, 'visual-summary');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [selectedId, setSelectedId] = useState<string>();
  const { theme } = section.value;
  const draft = useListDraft(section.value.cards, section.revision, async (cards, revision) => {
    try {
      await mutation.mutateAsync({ revision, value: { theme, cards } });
    } catch (error) {
      if (hasErrorCode(error, 'REVISION_CONFLICT')) {
        throw new ApiError({
          code: 'REVISION_CONFLICT',
          statusCode: 409,
          message:
            'Someone else saved these chapters first. Discard your changes to load their version, then try again.'
        });
      }
      throw error;
    }
  });
  const { items: cards } = draft;
  const selectedIndex = Math.max(
    0,
    cards.findIndex(({ id }) => id === selectedId)
  );
  const selected = cards[selectedIndex];
  const add = canWrite && cards.length < MAX_CARDS && (
    <Button disabled={mutation.isPending} onClick={() => setEditing({ card: 'new' })}>
      <Icons.add data-icon='inline-start' /> Add chapter card
    </Button>
  );

  async function saveCard(card: CardDraft) {
    if (editing && editing.card !== 'new') {
      const editedId = editing.card.id;
      const current = cards.find(({ id }) => id === editedId);
      if (!current || hashKey([current]) !== hashKey([editing.card])) throw conflict();
    }
    await draft.save(putItem(cards, card));
    setSelectedId(card.id);
  }

  return (
    <section aria-label='Chapters Summary'>
      <SectionHeader
        title='Chapters Summary'
        description='Add a card for each chapter and put them in reading order. Longer details scroll inside the card.'
        saved={section}
        book={book}
        lockedReason={lockedReason}
        action={cards.length > 0 && add}
      />
      {selected ? (
        <div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] xl:gap-8'>
          <div className='min-w-0 max-lg:max-h-72 max-lg:overflow-y-auto'>
            <ContentList
              items={cards}
              noun='chapter card'
              getName={titleOf}
              canEdit={canWrite}
              isSaving={mutation.isPending}
              onChange={draft.stage}
              onEdit={(card) => setEditing({ card })}
              renderItem={(card) => (
                <button
                  type='button'
                  aria-current={card.id === selected.id ? 'true' : undefined}
                  className='hover:text-brand focus-visible:ring-ring aria-[current=true]:text-brand rounded-sm text-left font-medium wrap-anywhere outline-none focus-visible:ring-2'
                  onClick={() => setSelectedId(card.id)}
                >
                  {titleOf(card)}
                </button>
              )}
            />
          </div>
          <aside
            aria-label='Chapter preview'
            className='mx-auto flex w-full max-w-[23rem] min-w-0 flex-col gap-3 lg:sticky lg:top-4'
          >
            <div className='flex flex-wrap items-center justify-between gap-2'>
              <p role='status' className='text-muted-foreground text-sm tabular-nums'>
                Card {selectedIndex + 1} of {cards.length}
              </p>
              <PhonePreview
                draft={section.value}
                startAt={selectedIndex}
                trigger={
                  <Button size='sm' variant='outline'>
                    Preview on phone
                  </Button>
                }
              />
            </div>
            <div
              key={selected.id}
              role='group'
              aria-label='Selected chapter card'
              className={readingCardFrame}
              style={{ borderRadius: theme.radius }}
            >
              <CardThemeContext value={theme}>
                <CardView card={selected} style={{ minHeight: '100%' }} />
              </CardThemeContext>
            </div>
            <div className='flex items-center justify-between gap-2'>
              <Button
                variant='outline'
                disabled={selectedIndex === 0}
                onClick={() => setSelectedId(cards[selectedIndex - 1]?.id)}
              >
                <Icons.chevronLeft data-icon='inline-start' /> Previous
              </Button>
              <Button
                variant='outline'
                disabled={selectedIndex === cards.length - 1}
                onClick={() => setSelectedId(cards[selectedIndex + 1]?.id)}
              >
                Next <Icons.chevronRight data-icon='inline-end' />
              </Button>
            </div>
            {canEdit && (
              <div className='flex flex-wrap gap-2'>
                {canWrite && (
                  <Button
                    disabled={mutation.isPending}
                    onClick={() => setEditing({ card: selected })}
                  >
                    <Icons.edit data-icon='inline-start' /> Edit content
                  </Button>
                )}
                {selected.type === 'concept' && (
                  <Button
                    variant='outline'
                    disabled={mutation.isPending}
                    onClick={() => setEditing({ card: selected, appearanceOnly: true })}
                  >
                    <Icons.palette data-icon='inline-start' /> Appearance
                  </Button>
                )}
              </div>
            )}
          </aside>
        </div>
      ) : (
        <ListEmpty
          icon='cards'
          title='No chapter cards yet'
          action={add}
          description='Add a chapter name and the details readers should take away.'
        />
      )}
      {canEdit && (
        <BookListSave
          dirty={draft.dirty}
          saving={mutation.isPending}
          onDiscard={draft.discard}
          onSave={() => saveListDraft(draft.save)}
        />
      )}
      <ItemSheet side='bottom' open={editing !== null} onClose={() => setEditing(null)}>
        {editing !== null && (
          <ChapterCardForm
            key={editing.card === 'new' ? 'new' : editing.card.id}
            card={editing.card === 'new' ? undefined : editing.card}
            theme={theme}
            appearanceOnly={Boolean(editing.appearanceOnly)}
            onSave={saveCard}
            onDone={() => setEditing(null)}
          />
        )}
      </ItemSheet>
    </section>
  );
}

function ChapterCardForm({
  card,
  theme,
  appearanceOnly,
  onSave,
  onDone
}: {
  card?: CardDraft;
  theme: CardTheme;
  appearanceOnly: boolean;
  onSave: (card: CardDraft) => Promise<void>;
  onDone: () => void;
}) {
  const id = useRef(card?.id);
  const chapterLayout =
    !card || (card.type === 'concept' && (appearanceOnly || Boolean(card.chapterStyle)));
  const showAppearance = appearanceOnly || !card;
  const limit = chapterLayout ? MAX_CHAPTER_DETAILS : 1000;
  const defaultStyle: ChapterStyle = {
    fontStyle: 'regular',
    fontFamily: 'inter',
    fontSize: 18,
    foreground: theme.foreground,
    background: theme.background
  };
  const defaultValues = {
    title: card?.content.headline ?? '',
    details: card?.content.body ?? '',
    style: card?.chapterStyle
      ? {
          ...card.chapterStyle,
          ...(card.chapterStyle.gradient && {
            gradient: gradientControls(card.chapterStyle.gradient)
          })
        }
      : defaultStyle
  };
  const schema = z.object({
    title: z
      .string()
      .trim()
      .min(appearanceOnly ? 0 : 1, 'Enter a chapter name')
      .max(200),
    details: z
      .string()
      .trim()
      .min(!appearanceOnly && chapterLayout ? 1 : 0, 'Enter the chapter details')
      .max(limit),
    style: showAppearance ? chapterStyleSchema : z.object(chapterStyleSchema.shape)
  });

  const makeCard = ({ title, details, style }: typeof defaultValues, cardId: string): CardDraft => {
    const base: CardDraft = card ?? {
      id: cardId,
      type: 'concept',
      content: { headline: '', eyebrow: '', body: '' },
      animation: 'none',
      visual: null
    };
    return {
      ...base,
      content: appearanceOnly ? base.content : { ...base.content, headline: title, body: details },
      ...(showAppearance && { chapterStyle: style })
    } as CardDraft;
  };

  const { save, formProps } = useItemForm({
    noun: appearanceOnly ? 'chapter card appearance' : 'chapter card',
    isNew: !card,
    onSave,
    onDone,
    submit: () => form.handleSubmit(),
    reset: () => {
      id.current = undefined;
      form.reset(defaultValues);
    }
  });
  const form = useAppForm({
    defaultValues,
    validators: { onSubmit: schema },
    onSubmitInvalid: focusFirstError,
    onSubmit: ({ value }) => {
      id.current ??= newItemId();
      return save(makeCard(schema.parse(value), id.current));
    }
  });

  return (
    <ItemForm
      {...formProps}
      description={
        appearanceOnly
          ? 'Customize the text and colors for this chapter card.'
          : 'Write the chapter name and what readers should take away.'
      }
      preview={
        <aside className='bg-muted/50 min-w-0 border-t px-5 py-4 sm:px-8 md:min-h-0 md:overflow-y-auto md:border-t-0 md:border-l'>
          <div className='mx-auto flex w-full max-w-[25rem] flex-col gap-3'>
            <h3 className='text-muted-foreground text-sm font-medium'>Mobile preview</h3>
            <form.Subscribe selector={(state) => state.values}>
              {(values) => {
                const preview = makeCard(
                  {
                    ...values,
                    title: values.title || 'Chapter name',
                    details: values.details || 'Your chapter summary will appear here.',
                    style: {
                      ...values.style,
                      fontSize: values.style.fontSize ?? defaultStyle.fontSize
                    }
                  },
                  'preview'
                );
                return (
                  <div
                    role='region'
                    aria-label='Chapter card preview'
                    className={cn(readingCardFrame, 'shadow-sm ring-1 ring-black/10')}
                    style={{ borderRadius: theme.radius }}
                  >
                    <CardThemeContext value={theme}>
                      <CardView card={preview} style={{ minHeight: '100%' }} />
                    </CardThemeContext>
                  </div>
                );
              }}
            </form.Subscribe>
          </div>
        </aside>
      }
    >
      {!appearanceOnly && (
        <>
          <form.AppField
            name='title'
            children={(field) => <field.TextField label='Chapter name' maxLength={200} required />}
          />
          <form.AppField
            name='details'
            children={(field) => (
              <field.TextareaField
                label='Chapter details'
                rows={6}
                maxLength={limit}
                showCount
                required={chapterLayout}
              />
            )}
          />
        </>
      )}
      {showAppearance && (
        <form.Subscribe selector={(state) => state.values.style}>
          {(style) => (
            <div className='flex flex-col gap-6'>
              <FieldSet>
                <FieldLegend variant='label'>Font library</FieldLegend>
                <div className='grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-6'>
                  {Object.entries(chapterFonts).map(([key, font]) => {
                    const family = key as NonNullable<ChapterStyle['fontFamily']>;
                    return (
                      <button
                        key={key}
                        type='button'
                        aria-pressed={(style.fontFamily ?? 'inter') === family}
                        onClick={() => form.setFieldValue('style.fontFamily', family)}
                        className='hover:border-muted-foreground/60 focus-visible:ring-ring aria-pressed:border-ring aria-pressed:bg-muted flex min-w-0 flex-col items-start gap-1 rounded-lg border p-3 text-left outline-none focus-visible:ring-2'
                      >
                        <span
                          aria-hidden='true'
                          className='text-2xl leading-none'
                          style={{ fontFamily: font.css }}
                        >
                          Aa
                        </span>
                        <span className='text-sm font-medium wrap-anywhere'>{font.name}</span>
                        <span className='text-muted-foreground text-xs'>{font.category}</span>
                      </button>
                    );
                  })}
                </div>
              </FieldSet>
              <FieldSet>
                <FieldLegend variant='label'>Text style</FieldLegend>
                <ToggleGroup
                  size='sm'
                  variant='outline'
                  value={[style.fontStyle]}
                  onValueChange={(values) => {
                    const next = CHAPTER_TEXT_STYLES.find((value) => value === values[0]);
                    if (next) form.setFieldValue('style.fontStyle', next);
                  }}
                  aria-label='Text style'
                  className='flex-wrap'
                >
                  {CHAPTER_TEXT_STYLES.map((value) => (
                    <ToggleGroupItem
                      key={value}
                      value={value}
                      className={cn(
                        value.startsWith('bold') && 'font-bold',
                        value.endsWith('italic') && 'italic'
                      )}
                    >
                      {fontStyles[value]}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                <FieldGroup className='grid grid-cols-2 gap-3'>
                  <form.AppField
                    name='style.fontSize'
                    children={(field) => (
                      <field.TextField label='Text size' type='number' min={14} max={28} required />
                    )}
                  />
                  <form.AppField
                    name='style.foreground'
                    children={(field) => (
                      <field.TextField label='Text color' type='color' required />
                    )}
                  />
                </FieldGroup>
              </FieldSet>
              <FieldSet>
                <FieldLegend variant='label'>Card background</FieldLegend>
                <ToggleGroup
                  variant='outline'
                  size='sm'
                  value={[style.gradient ? 'gradient' : 'solid']}
                  onValueChange={([value]) => {
                    if (value === 'solid') form.setFieldValue('style.gradient', undefined);
                    if (value === 'gradient' && !style.gradient) {
                      form.setFieldValue(
                        'style.gradient',
                        gradientControls({
                          end: style.background,
                          direction: 'vertical'
                        })
                      );
                    }
                  }}
                  aria-label='Background type'
                >
                  <ToggleGroupItem value='solid'>Solid</ToggleGroupItem>
                  <ToggleGroupItem value='gradient'>Gradient</ToggleGroupItem>
                </ToggleGroup>
                <div className='grid grid-cols-3 gap-2'>
                  {(style.gradient ? gradientBackgrounds : solidBackgrounds).map(
                    ({ name, ...preset }) => {
                      const gradient = preset.gradient && gradientControls(preset.gradient);
                      const active =
                        style.background === preset.background &&
                        style.foreground === preset.foreground &&
                        style.gradient?.end === gradient?.end &&
                        style.gradient?.angle === gradient?.angle &&
                        style.gradient?.balance === gradient?.balance;
                      return (
                        <button
                          key={name}
                          type='button'
                          aria-pressed={active}
                          className='focus-visible:ring-ring aria-pressed:ring-ring grid min-h-12 place-items-center rounded-md p-2 text-xs font-semibold outline-none hover:opacity-90 focus-visible:ring-2 aria-pressed:ring-2 aria-pressed:ring-offset-2'
                          style={{
                            background: chapterBackground(preset),
                            color: preset.foreground
                          }}
                          onClick={() =>
                            form.setFieldValue('style', { ...style, ...preset, gradient })
                          }
                        >
                          {name}
                        </button>
                      );
                    }
                  )}
                </div>
                <FieldGroup className='grid grid-cols-2 gap-3'>
                  <form.AppField
                    name='style.background'
                    children={(field) => (
                      <field.TextField
                        label={style.gradient ? 'Start color' : 'Card color'}
                        type='color'
                        required
                      />
                    )}
                  />
                  {style.gradient && (
                    <form.AppField
                      name='style.gradient.end'
                      children={(field) => (
                        <field.TextField label='End color' type='color' required />
                      )}
                    />
                  )}
                </FieldGroup>
                {style.gradient && (
                  <FieldGroup className='grid gap-5 sm:grid-cols-2'>
                    <form.AppField
                      name='style.gradient.angle'
                      children={(field) => (
                        <field.SliderField
                          label='Gradient angle'
                          min={0}
                          max={360}
                          step={5}
                          unit='degree'
                        />
                      )}
                    />
                    <form.AppField
                      name='style.gradient.balance'
                      children={(field) => (
                        <field.SliderField
                          label='Gradient balance'
                          min={10}
                          max={90}
                          unit='percent'
                        />
                      )}
                    />
                  </FieldGroup>
                )}
              </FieldSet>
              <Button
                type='button'
                variant='ghost'
                className='self-start'
                onClick={() => form.setFieldValue('style', defaultStyle)}
              >
                Reset appearance
              </Button>
            </div>
          )}
        </form.Subscribe>
      )}
    </ItemForm>
  );
}
