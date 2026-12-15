'use client';

import { createUsePuck, Puck, useGetPuck } from '@puckeditor/core';
import '@puckeditor/core/no-external.css';
import {
  memo,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react';
import { Icons } from '@/components/icons';
import { SortableList, type DragHandle } from '@/components/sortable-list';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { CARD_TYPE_INFO } from '../constants/card-types';
import { CARD_TYPES, type CardType } from '../contract/card-contract';
import {
  MAX_CARDS,
  type CardDraft,
  type CardTheme,
  type ExperienceDraft
} from '../contract/card-draft';
import { CARD_WIDTH, CardThumb } from '../renderer/card-thumb';
import { getCardProblems } from '../utils/release';
import { CARDS_ZONE, fromEditor, toEditor } from './adapter';
import { studioConfig, TEXT_INPUTS, type StudioConfig } from './config';
import './studio.css';

const usePuck = createUsePuck<StudioConfig>();
const OVERRIDES = { fieldTypes: TEXT_INPUTS };
const IFRAME = { enabled: false };

/**
 * Where a visual summary is designed: every card in order on the left, the cards at phone size in
 * the middle, and what the selected card says and looks like on the right. Puck keeps the canvas,
 * the selection and the undo history. Give it a new `key` to load another draft.
 */
export function CardStudio({
  draft,
  canEditCopy,
  startAt,
  onChange,
  header
}: {
  draft: ExperienceDraft;
  /** Designers change how cards look, not what they say. */
  canEditCopy: boolean;
  /** The card to open on. */
  startAt?: string;
  onChange: (draft: ExperienceDraft) => void;
  /** Title and Save, given the card that is open. */
  header: (undo: ReactNode, openCard: number) => ReactNode;
}) {
  const [data] = useState(() => toEditor(draft, canEditCopy));
  const [isFull, setIsFull] = useState(draft.cards.length >= MAX_CARDS);
  const permissions = useMemo(
    () => ({
      insert: canEditCopy && !isFull,
      duplicate: canEditCopy && !isFull,
      delete: canEditCopy,
      drag: canEditCopy
    }),
    [canEditCopy, isFull]
  );

  return (
    // oxlint-disable-next-line shadcn/no-unknown-classes -- styled in studio.css
    <div className='card-studio flex min-h-0 flex-1 flex-col'>
      <Puck
        config={studioConfig}
        data={data}
        iframe={IFRAME}
        overrides={OVERRIDES}
        permissions={permissions}
        onChange={(next) => {
          const changed = fromEditor(next);
          setIsFull(changed.cards.length >= MAX_CARDS);
          onChange(changed);
        }}
      >
        <StudioLayout canEditCopy={canEditCopy} isFull={isFull} startAt={startAt} header={header} />
      </Puck>
    </div>
  );
}

const PANELS = [
  ['cards', 'Cards'],
  ['canvas', 'Canvas'],
  ['edit', 'Edit']
] as const;
type Panel = (typeof PANELS)[number][0];

function StudioLayout({
  canEditCopy,
  isFull,
  startAt,
  header
}: {
  canEditCopy: boolean;
  isFull: boolean;
  startAt?: string;
  header: (undo: ReactNode, openCard: number) => ReactNode;
}) {
  // Below 60rem only one of the three fits
  const [panel, setPanel] = useState<Panel>('canvas');
  const getPuck = useGetPuck();
  const content = usePuck((s) => s.appState.data.content);
  const theme = usePuck((s) => s.appState.data.root.props?.theme);
  const selected = usePuck((s) => s.appState.ui.itemSelector?.index ?? -1);
  const previewMode = usePuck((s) => s.appState.ui.previewMode);
  const [announcement, setAnnouncement] = useState('');

  // The small pictures may lag behind typing; the canvas doesn't
  const latestCards = useMemo(
    () => fromEditor({ root: { props: { theme: theme! } }, content }).cards,
    [content, theme]
  );
  const cards = useDeferredValue(latestCards);
  const card = latestCards[selected] as CardDraft | undefined;

  const select = (index: number) => {
    const { dispatch, appState } = getPuck();
    dispatch({
      type: 'setUi',
      ui: { itemSelector: index < 0 ? null : { index, zone: CARDS_ZONE } }
    });
    const id = appState.data.content[index]?.props.id as string | undefined;
    if (id) scrollToCard(id);
  };

  // Opened from a card on the book's page
  const start = useRef(startAt);
  useEffect(() => {
    if (!start.current) return;
    const index = getPuck().appState.data.content.findIndex(
      ({ props }) => props.id === start.current
    );
    start.current = undefined;
    if (index < 0) return;
    getPuck().dispatch({
      type: 'setUi',
      ui: { itemSelector: { index, zone: CARDS_ZONE } }
    });
    // Puck draws the canvas a moment after it mounts
    const timer = setTimeout(() => scrollToCard(getPuck().appState.data.content[index].props.id));
    return () => clearTimeout(timer);
  }, [getPuck]);

  // Puck's own Ctrl+I turns editing off, with nothing on this screen to turn it on again
  useEffect(() => {
    if (previewMode === 'edit') return;
    getPuck().dispatch({ type: 'setUi', ui: { previewMode: 'edit' } });
  }, [previewMode, getPuck]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= latestCards.length || to === from) return;
    getPuck().dispatch({
      type: 'reorder',
      sourceIndex: from,
      destinationIndex: to,
      destinationZone: CARDS_ZONE
    });
    select(to);
    setAnnouncement(`Card moved to position ${to + 1} of ${latestCards.length}`);
  };

  const add = (type: CardType) => {
    const index = selected < 0 ? latestCards.length : selected + 1;
    getPuck().dispatch({
      type: 'insert',
      componentType: type,
      destinationIndex: index,
      destinationZone: CARDS_ZONE,
      id: crypto.randomUUID()
    });
    select(index);
    setPanel('edit');
    setAnnouncement(`${CARD_TYPE_INFO[type].label} card added at position ${index + 1}`);
  };

  const remove = () => {
    getPuck().dispatch({ type: 'remove', index: selected, zone: CARDS_ZONE });
    select(Math.min(selected, latestCards.length - 2));
    setAnnouncement('Card deleted. Undo brings it back.');
  };

  const duplicate = () => {
    getPuck().dispatch({ type: 'duplicate', sourceIndex: selected, sourceZone: CARDS_ZONE });
    select(selected + 1);
    setAnnouncement('Card duplicated');
  };

  if (!theme) return null;
  const show = (name: Panel) => panel !== name && '@max-[60rem]:hidden';

  return (
    <div className='@container flex min-h-0 flex-1 flex-col'>
      {header(<UndoButtons />, Math.max(selected, 0))}
      <div
        role='group'
        aria-label='What to show'
        className='flex shrink-0 gap-1 border-b p-2 @min-[60rem]:hidden'
      >
        {PANELS.map(([name, label]) => (
          <Button
            key={name}
            variant={panel === name ? 'secondary' : 'ghost'}
            aria-pressed={panel === name}
            className='flex-1'
            onClick={() => setPanel(name)}
          >
            {label}
          </Button>
        ))}
      </div>

      <div className='flex min-h-0 flex-1'>
        <aside
          aria-label='Cards in order'
          className={cn(
            'flex w-full shrink-0 flex-col @min-[60rem]:w-60 @min-[60rem]:border-r',
            show('cards')
          )}
        >
          <div className='p-2'>
            <ListButton
              isSelected={selected < 0}
              onClick={() => {
                select(-1);
                setPanel('edit');
              }}
            >
              <span
                aria-hidden
                className='grid size-9 shrink-0 place-items-center rounded-md text-sm font-bold'
                style={{ backgroundColor: theme.background, color: theme.foreground }}
              >
                Aa
              </span>
              <span className='font-medium'>Colours and sizes</span>
            </ListButton>
          </div>
          <div className='min-h-0 flex-1 overflow-y-auto border-t p-2'>
            {cards.length === 0 && (
              <p className='text-muted-foreground p-2 text-sm'>
                No cards yet. A hook is a good way to start.
              </p>
            )}
            <SortableList
              items={cards}
              getName={(item) => CARD_TYPE_INFO[item.type].label}
              onMove={(_, item, to) =>
                move(
                  latestCards.findIndex(({ id }) => id === item.id),
                  to
                )
              }
              className='flex flex-col gap-1'
            >
              {(item, handle, { index }) => (
                <CardRow
                  card={item}
                  theme={theme}
                  index={index}
                  isSelected={index === selected}
                  handle={canEditCopy ? handle : undefined}
                  onSelect={() => {
                    select(index);
                    setPanel('edit');
                  }}
                />
              )}
            </SortableList>
          </div>
          {canEditCopy && (
            <div className='border-t p-2'>
              <AddCard isFull={isFull} onAdd={add} />
            </div>
          )}
        </aside>

        <section
          aria-label='Canvas'
          className={cn(
            'bg-muted min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-12',
            show('canvas')
          )}
        >
          <div className='mx-auto' style={{ width: CARD_WIDTH, maxWidth: '100%' }}>
            <Puck.Preview />
          </div>
        </section>

        <aside
          aria-label={card ? 'Edit this card' : 'Colours and sizes'}
          className={cn(
            'w-full shrink-0 overflow-y-auto p-4 @min-[60rem]:w-84 @min-[60rem]:border-l',
            show('edit')
          )}
        >
          {card ? (
            <CardPanelHeader
              card={card}
              index={selected}
              count={latestCards.length}
              canArrange={canEditCopy}
              isFull={isFull}
              onMove={(to) => move(selected, to)}
              onDuplicate={duplicate}
              onRemove={remove}
            />
          ) : (
            <header className='mb-5'>
              <h2 className='font-semibold'>Colours and sizes</h2>
              <p className='text-muted-foreground text-sm'>Every card shares these.</p>
            </header>
          )}
          {/* oxlint-disable-next-line shadcn/no-unknown-classes -- styled in studio.css */}
          <div className='card-studio-fields'>
            <Puck.Fields wrapFields={false} />
          </div>
        </aside>
      </div>
      <p role='status' className='sr-only'>
        {announcement}
      </p>
    </div>
  );
}

function scrollToCard(id: string) {
  // A frame later, when a card that was just added is on the canvas
  requestAnimationFrame(() =>
    document
      .querySelector(`[data-puck-component="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: 'center' })
  );
}

function UndoButtons() {
  const getPuck = useGetPuck();
  const history = usePuck((s) => s.history);

  /** Puck's history also holds what was selected, which would close the card being edited. */
  const step = (direction: 'back' | 'forward') => {
    const openId = getPuck().selectedItem?.props.id;
    history[direction]();
    const index = getPuck().appState.data.content.findIndex(({ props }) => props.id === openId);
    if (index < 0) return;
    getPuck().dispatch({
      type: 'setUi',
      ui: { itemSelector: { index, zone: CARDS_ZONE } }
    });
  };

  return (
    <>
      <Button
        variant='ghost'
        size='icon'
        aria-label='Undo'
        title='Undo (Ctrl+Z)'
        aria-disabled={!history.hasPast}
        className='aria-disabled:opacity-40'
        onClick={() => step('back')}
      >
        <Icons.undo />
      </Button>
      <Button
        variant='ghost'
        size='icon'
        aria-label='Redo'
        title='Redo (Ctrl+Y)'
        aria-disabled={!history.hasFuture}
        className='aria-disabled:opacity-40'
        onClick={() => step('forward')}
      >
        <Icons.redo />
      </Button>
    </>
  );
}

function ListButton({
  isSelected,
  onClick,
  children
}: {
  isSelected: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type='button'
      aria-current={isSelected || undefined}
      onClick={onClick}
      className={cn(
        'focus-visible:ring-ring flex w-full min-w-0 items-center gap-2.5 rounded-md p-1.5 text-left text-sm outline-none focus-visible:ring-2',
        isSelected ? 'bg-accent ring-brand ring-1' : 'hover:bg-accent'
      )}
    >
      {children}
    </button>
  );
}

const Thumb = memo(CardThumb);

function CardRow({
  card,
  theme,
  index,
  isSelected,
  handle,
  onSelect
}: {
  card: CardDraft;
  theme: CardTheme;
  index: number;
  isSelected: boolean;
  handle?: DragHandle;
  onSelect: () => void;
}) {
  const { label } = CARD_TYPE_INFO[card.type];
  const problems = getCardProblems(card);
  const { setActivatorNodeRef, attributes, listeners } = handle ?? {};

  return (
    <div className='flex items-center'>
      <ListButton isSelected={isSelected} onClick={onSelect}>
        <span className='text-muted-foreground w-4 shrink-0 text-right tabular-nums'>
          {index + 1}
        </span>
        <span className='ring-border shrink-0 overflow-hidden rounded-sm ring-1'>
          <Thumb card={card} theme={theme} width={36} />
        </span>
        <span className='min-w-0 flex-1'>
          <span className='block font-medium'>{label}</span>
          <span className='text-muted-foreground block truncate'>
            {card.content.headline || 'No headline'}
          </span>
        </span>
        {problems.length > 0 && (
          <>
            <Icons.alertCircle aria-hidden className='text-warning size-4 shrink-0' />
            <span className='sr-only'>, not finished</span>
          </>
        )}
      </ListButton>
      {handle && (
        <button
          ref={setActivatorNodeRef}
          type='button'
          className='text-muted-foreground hover:text-foreground focus-visible:ring-ring grid h-8 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-md outline-none focus-visible:ring-2 active:cursor-grabbing'
          {...attributes}
          {...listeners}
          aria-label={`Reorder card ${index + 1}, ${label}`}
        >
          <Icons.gripVertical aria-hidden className='size-4' />
        </button>
      )}
    </div>
  );
}

function AddCard({ isFull, onAdd }: { isFull: boolean; onAdd: (type: CardType) => void }) {
  if (isFull) {
    return (
      <p className='text-muted-foreground p-1.5 text-sm'>
        {MAX_CARDS} cards is the most a summary can have.
      </p>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant='outline' className='w-full' />}>
        <Icons.add /> Add a card
      </DropdownMenuTrigger>
      <DropdownMenuContent align='start' side='top' className='max-h-96 w-72'>
        {CARD_TYPES.map((type) => {
          const { label, hint, icon } = CARD_TYPE_INFO[type];
          const Icon = Icons[icon];
          return (
            <DropdownMenuItem key={type} className='items-start' onClick={() => onAdd(type)}>
              <Icon aria-hidden className='mt-0.5' />
              <span>
                <span className='block font-medium'>{label}</span>
                <span className='text-muted-foreground block'>{hint}</span>
              </span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function CardPanelHeader({
  card,
  index,
  count,
  canArrange,
  isFull,
  onMove,
  onDuplicate,
  onRemove
}: {
  card: CardDraft;
  index: number;
  count: number;
  canArrange: boolean;
  isFull: boolean;
  onMove: (to: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const problems = getCardProblems(card);
  const { label, hint } = CARD_TYPE_INFO[card.type];
  const actions = [
    { label: 'Move earlier', icon: 'arrowUp', isOff: index === 0, run: () => onMove(index - 1) },
    {
      label: 'Move later',
      icon: 'arrowDown',
      isOff: index === count - 1,
      run: () => onMove(index + 1)
    },
    { label: 'Duplicate card', icon: 'copy', isOff: isFull, run: onDuplicate },
    { label: 'Delete card', icon: 'trash', isOff: false, run: onRemove }
  ] as const;

  return (
    <header className='mb-5 flex flex-col gap-3'>
      <div className='flex items-start justify-between gap-2'>
        <div>
          <h2 className='font-semibold'>
            {index + 1}. {label}
          </h2>
          <p className='text-muted-foreground text-sm'>{hint}</p>
        </div>
        {canArrange && (
          <div className='flex shrink-0'>
            {actions.map(({ label: name, icon, isOff, run }) => {
              const Icon = Icons[icon];
              return (
                <Button
                  key={name}
                  variant='ghost'
                  size='icon-sm'
                  aria-label={name}
                  title={name}
                  aria-disabled={isOff}
                  className='aria-disabled:opacity-40'
                  onClick={() => !isOff && run()}
                >
                  <Icon />
                </Button>
              );
            })}
          </div>
        )}
      </div>
      {!canArrange && (
        <p className='text-muted-foreground text-sm'>
          You can change the image and how the card arrives. Content Editors write the words.
        </p>
      )}
      {problems.length > 0 && (
        <div className='bg-muted rounded-lg p-3 text-sm'>
          <p className='text-warning flex items-center gap-1.5 font-medium'>
            <Icons.alertCircle aria-hidden className='size-4' /> Before this can be published
          </p>
          <ul className='mt-1 list-disc pl-5'>
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
