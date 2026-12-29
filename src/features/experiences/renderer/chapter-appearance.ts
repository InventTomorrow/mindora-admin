import localFont from 'next/font/local';
import { mixHex } from '@/lib/contrast';
import type { ChapterStyle } from '../contract/card-contract';
import { cardFont } from './card-parts';

const lora = localFont({
  src: [
    { path: './fonts/Lora-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/Lora-Bold.ttf', weight: '700', style: 'normal' },
    { path: './fonts/Lora-Italic.ttf', weight: '400', style: 'italic' },
    { path: './fonts/Lora-BoldItalic.ttf', weight: '700', style: 'italic' }
  ],
  display: 'swap',
  preload: false
});

const jetBrains = localFont({
  src: [
    { path: './fonts/JetBrainsMono-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/JetBrainsMono-Bold.ttf', weight: '700', style: 'normal' },
    { path: './fonts/JetBrainsMono-Italic.ttf', weight: '400', style: 'italic' },
    { path: './fonts/JetBrainsMono-BoldItalic.ttf', weight: '700', style: 'italic' }
  ],
  display: 'swap',
  preload: false
});

const sourceSans3 = localFont({
  src: [
    { path: './fonts/SourceSans3-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/SourceSans3-Bold.ttf', weight: '700', style: 'normal' },
    { path: './fonts/SourceSans3-Italic.ttf', weight: '400', style: 'italic' },
    { path: './fonts/SourceSans3-BoldItalic.ttf', weight: '700', style: 'italic' }
  ],
  display: 'swap',
  preload: false
});

const libreBaskerville = localFont({
  src: [
    { path: './fonts/LibreBaskerville-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/LibreBaskerville-Bold.ttf', weight: '700', style: 'normal' },
    { path: './fonts/LibreBaskerville-Italic.ttf', weight: '400', style: 'italic' },
    { path: './fonts/LibreBaskerville-BoldItalic.ttf', weight: '700', style: 'italic' }
  ],
  display: 'swap',
  preload: false
});

const atkinsonHyperlegible = localFont({
  src: [
    { path: './fonts/AtkinsonHyperlegible-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/AtkinsonHyperlegible-Bold.ttf', weight: '700', style: 'normal' },
    { path: './fonts/AtkinsonHyperlegible-Italic.ttf', weight: '400', style: 'italic' },
    { path: './fonts/AtkinsonHyperlegible-BoldItalic.ttf', weight: '700', style: 'italic' }
  ],
  display: 'swap',
  preload: false
});

export const chapterFonts = {
  inter: { name: 'Inter', category: 'Sans serif', css: cardFont.style.fontFamily },
  lora: { name: 'Lora', category: 'Serif', css: lora.style.fontFamily },
  'jetbrains-mono': {
    name: 'JetBrains Mono',
    category: 'Monospace',
    css: jetBrains.style.fontFamily
  },
  'source-sans-3': {
    name: 'Source Sans 3',
    category: 'Sans serif',
    css: sourceSans3.style.fontFamily
  },
  'libre-baskerville': {
    name: 'Libre Baskerville',
    category: 'Serif',
    css: libreBaskerville.style.fontFamily
  },
  'atkinson-hyperlegible': {
    name: 'Atkinson Hyperlegible',
    category: 'Sans serif',
    css: atkinsonHyperlegible.style.fontFamily
  }
} as const;

export function chapterBackground({
  background,
  gradient
}: Pick<ChapterStyle, 'background' | 'gradient'>) {
  if (!gradient) return background;
  const direction =
    gradient.angle === undefined
      ? gradient.direction === 'vertical'
        ? 'to bottom'
        : 'to right'
      : gradient.angle + 'deg';
  if (gradient.balance !== undefined && gradient.balance !== 50) {
    const midpoint = mixHex(background, gradient.end, 0.5);
    return `linear-gradient(${direction}, ${background}, ${midpoint} ${gradient.balance}%, ${gradient.end})`;
  }
  return `linear-gradient(${direction}, ${background}, ${gradient.end})`;
}
