'use client';

import type { Config, Field, Overrides } from '@puckeditor/core';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { CARD_TYPE_INFO, createCard } from '../constants/card-types';
import { CARD_TYPES, LIST_LIMITS, type CardType } from '../contract/card-contract';
import { CardThemeContext } from '../renderer/card-parts';
import { CARD_HEIGHT } from '../renderer/card-thumb';
import { CardView, type CardViewData } from '../renderer/card-view';
import { toCard, toProps, type EditorProps, type EditorRoot } from './adapter';
import {
  AnimationInput,
  CardAnswersInput,
  ImageInput,
  ItemsInput,
  LinesInput,
  PointsInput,
  TextInput,
  VerifiedInput,
  type InputProps
} from './inputs';
import { ThemeInput } from './theme-input';

export type StudioConfig = Config<EditorProps, EditorRoot>;

type AnyInput = Omit<InputProps<unknown>, 'onChange'> & { onChange: (value: never) => void };

type PanelField<T> = { type: 'custom'; render: (props: InputProps<T>) => ReactElement };

/** One of our own inputs in Puck's panel, so it looks and works like every other form here. */
const input = <P extends AnyInput>(
  Input: ComponentType<P>,
  options: Omit<P, keyof AnyInput>
): PanelField<P['value']> => ({
  type: 'custom',
  // TypeScript can't see that the two halves make up `P`
  render: ({ id, value, onChange, readOnly }) => (
    <Input {...({ ...options, id, value, onChange, readOnly } as unknown as P)} />
  )
});

type TextOptions = { label: string; hint?: string; maxLength: number; rows?: number };

/** Text that can also be typed straight onto the card. `TEXT_INPUTS` draws it in the panel. */
const onCard = (placeholder: string, options: TextOptions): Field<string> => ({
  type: options.rows ? 'textarea' : 'text',
  contentEditable: true,
  placeholder,
  metadata: options
});

const text = (options: TextOptions) => input(TextInput, options);

export const TEXT_INPUTS: Overrides<StudioConfig>['fieldTypes'] = {
  text: (props) => <MetadataText {...props} />,
  textarea: (props) => <MetadataText {...props} />
};

function MetadataText({
  field,
  id = '',
  value,
  onChange,
  readOnly
}: {
  field: { metadata?: object };
  id?: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
}) {
  return (
    <TextInput
      {...(field.metadata as TextOptions)}
      id={id}
      value={value ?? ''}
      onChange={onChange}
      readOnly={readOnly}
    />
  );
}

const question = {
  answers: input(CardAnswersInput, { max: LIST_LIMITS.options.max }),
  feedback: text({
    label: 'Why it’s correct',
    hint: 'Shown after readers answer.',
    maxLength: 1000,
    rows: 3
  })
};

const lines = (label: string, itemLabel: string, { max }: { max: number }) =>
  input(LinesInput, { label, itemLabel, max });

type FieldsOf<T extends CardType> = { [K in keyof EditorProps[T]]?: Field<EditorProps[T][K]> };

/** What each type of card asks for, besides its headline and text. */
const OWN_FIELDS: { [T in CardType]: FieldsOf<T> } = {
  hook: {},
  concept: {},
  comparison: {
    items: input(ItemsInput, {
      label: 'The two sides',
      names: ['First side', 'Second side, highlighted'],
      ...LIST_LIMITS.comparison
    })
  },
  mindset_shift: {
    items: input(ItemsInput, {
      label: 'The shift',
      names: ['Old view', 'New view, highlighted'],
      ...LIST_LIMITS.mindset_shift
    })
  },
  framework: {
    items: input(ItemsInput, { label: 'Parts', names: 'Part', ...LIST_LIMITS.framework })
  },
  process: {
    items: input(ItemsInput, { label: 'Steps', names: 'Step', ...LIST_LIMITS.process })
  },
  case_study: { verified: input(VerifiedInput, {}) },
  data_insight: {
    points: input(PointsInput, LIST_LIMITS.data_insight),
    unit: text({ label: 'Unit', hint: 'Such as %, people or $.', maxLength: 20 }),
    source: text({ label: 'Where the numbers come from', maxLength: 300 })
  },
  scenario: question,
  quiz: question,
  reflection: { prompts: lines('Questions', 'Question', LIST_LIMITS.reflection) },
  action_plan: { tasks: lines('Tasks', 'Task', LIST_LIMITS.action_plan) },
  recap: { takeaways: lines('Takeaways', 'Takeaway', LIST_LIMITS.recap) }
};

const component = (type: CardType) => ({
  label: CARD_TYPE_INFO[type].label,
  defaultProps: toProps(createCard(type, '')),
  fields: {
    eyebrow: onCard('Small line above', {
      label: 'Line above the headline',
      hint: 'Optional.',
      maxLength: 80
    }),
    headline: onCard('Headline', { label: 'Headline', maxLength: 200 }),
    body: onCard(type === 'case_study' ? 'Tell the story' : 'Text', {
      label: 'Text',
      hint: type === 'case_study' ? undefined : 'Optional.',
      maxLength: 1000,
      rows: 4
    }),
    ...OWN_FIELDS[type],
    image: input(ImageInput, {}),
    animation: input(AnimationInput, {})
  },
  render: ({
    id,
    puck: _puck,
    editMode: _editMode,
    ...props
  }: Parameters<typeof toCard>[2] & { id: string; puck: unknown; editMode?: boolean }) => (
    // On the canvas the copy is elements people type into, which is what CardViewData allows
    <CardView card={toCard(type, id, props) as CardViewData} style={{ minHeight: CARD_HEIGHT }} />
  )
});

export const studioConfig = {
  components: Object.fromEntries(CARD_TYPES.map((type) => [type, component(type)])),
  root: {
    fields: { theme: input(ThemeInput, {}) },
    render: ({ children, theme }: EditorRoot & { children: ReactNode }) => (
      <CardThemeContext value={theme}>{children}</CardThemeContext>
    )
  }
} as unknown as StudioConfig;
