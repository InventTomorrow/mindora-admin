'use client';

import { Inter } from 'next/font/google';
import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { DEFAULT_THEME } from '../constants/palettes';
import type { CardTheme } from '../contract/card-draft';

/** The app draws cards in Inter, unlike the rest of its screens and this admin. */
export const cardFont = Inter({ subsets: ['latin'], display: 'swap' });

/**
 * Web copies of the app's card parts (client/src/features/experiences/components/card-parts.tsx).
 * Cards draw with their own colours, so sizes and colours are inline styles, not theme classes.
 */
export const CardThemeContext = createContext<CardTheme>(DEFAULT_THEME);
export const useCardTheme = () => useContext(CardThemeContext);

const SIZES = {
  hero: [32, 39, 700],
  headline: [25, 32, 700],
  label: [17, 24, 600],
  body: [16, 25, 400],
  small: [13, 19, 600]
} as const;

export function CardText({
  as: Element = 'p',
  variant = 'body',
  onAccent,
  style,
  children
}: {
  as?: 'p' | 'span' | 'h3';
  variant?: keyof typeof SIZES;
  onAccent?: boolean;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const { accentForeground, foreground, typeScale } = useCardTheme();
  const [fontSize, lineHeight, fontWeight] = SIZES[variant];
  return (
    <Element
      style={{
        display: 'block',
        margin: 0,
        color: onAccent ? accentForeground : foreground,
        fontSize: fontSize * typeScale,
        lineHeight: `${lineHeight * typeScale}px`,
        fontWeight,
        overflowWrap: 'anywhere',
        whiteSpace: 'pre-wrap',
        ...style
      }}
    >
      {children}
    </Element>
  );
}

/** Nodes as well as text: in the studio these are typed straight onto the card. */
export type CardCopyText = { eyebrow: ReactNode; headline: ReactNode; body: ReactNode };

export function CardCopy({ copy, hero }: { copy: CardCopyText; hero?: boolean }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {copy.eyebrow && <CardText variant='small'>{copy.eyebrow}</CardText>}
      <CardText as='h3' variant={hero ? 'hero' : 'headline'}>
        {copy.headline}
      </CardText>
      {copy.body && <CardText>{copy.body}</CardText>}
    </div>
  );
}

export function Panel({ children, filled }: { children: ReactNode; filled?: boolean }) {
  const { accent, foreground, radius, spacing } = useCardTheme();
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        padding: spacing,
        borderRadius: radius,
        border: `1px solid ${filled ? accent : `${foreground}40`}`,
        backgroundColor: filled ? accent : undefined
      }}
    >
      {children}
    </div>
  );
}

/** Filled accent tag. It is always text, so its meaning never depends on colour. */
export function Tag({ label }: { label: string }) {
  const { accent } = useCardTheme();
  return (
    <div
      style={{
        alignSelf: 'flex-start',
        borderRadius: 999,
        padding: '4px 12px',
        backgroundColor: accent
      }}
    >
      <CardText variant='small' onAccent>
        {label}
      </CardText>
    </div>
  );
}

/** A row led by a number on the accent colour. */
export function MarkedRow({ mark, label, body }: { mark: string; label: string; body?: string }) {
  const { accent } = useCardTheme();
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <div
        aria-hidden
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          minWidth: 28,
          minHeight: 28,
          padding: '0 6px',
          borderRadius: 999,
          backgroundColor: accent
        }}
      >
        <CardText as='span' variant='small' onAccent>
          {mark}
        </CardText>
      </div>
      <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <CardText variant='label'>{label}</CardText>
        {body && <CardText>{body}</CardText>}
      </div>
    </div>
  );
}
