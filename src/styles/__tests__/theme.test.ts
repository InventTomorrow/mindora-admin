import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8');

function readTokens(selector: string) {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map(([, name, hex]) => [name, hex])
  ) as Record<string, string>;
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(rgb: number[]) {
  const [r, g, b] = rgb
    .map((value) => value / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number[], b: number[]) {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const blend = (top: string, base: string, alpha: number) =>
  channels(top).map((c, i) => c * alpha + channels(base)[i] * (1 - alpha));

const light = readTokens(':root');
const modes = { light, dark: { ...light, ...readTokens('.dark') } };

const TEXT_PAIRS = [
  ['foreground', 'background'],
  ['foreground', 'sidebar'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'],
  ['muted-foreground', 'muted'],
  ['muted-foreground', 'sidebar'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['brand', 'background'],
  ['brand', 'sidebar-accent'],
  ['brand-foreground', 'brand'],
  ['destructive-foreground', 'destructive'],
  ['destructive', 'background']
];

describe.each(Object.entries(modes))('%s theme', (_mode, tokens) => {
  it.each(TEXT_PAIRS)('%s on %s reads at 4.5:1', (text, surface) => {
    expect(contrast(channels(tokens[text]), channels(tokens[surface]))).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['success', 'warning', 'info', 'destructive'])('%s reads on its own tint', (name) => {
    for (const alpha of [0.1, 0.2]) {
      const tint = blend(tokens[name], tokens.background, alpha);
      expect(contrast(channels(tokens[name]), tint)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(['input', 'ring'])('%s is visible against the page at 3:1', (name) => {
    expect(contrast(channels(tokens[name]), channels(tokens.background))).toBeGreaterThanOrEqual(3);
  });

  it.each([1, 2, 3, 4, 5, 6])('cover %i carries its title', (n) => {
    expect(
      contrast(channels(tokens['cover-foreground']), channels(tokens[`cover-${n}`]))
    ).toBeGreaterThanOrEqual(4.5);
  });
});
