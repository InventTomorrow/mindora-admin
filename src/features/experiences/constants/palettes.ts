import type { CardTheme } from '../contract/card-draft';

const shape = { radius: 16, typeScale: 1, spacing: 16 };

/** Colours that go together and stay readable. The first one is what a new summary starts with. */
export const CARD_PALETTES: { id: string; name: string; theme: CardTheme }[] = [
  {
    id: 'deep_water',
    name: 'Deep water',
    theme: {
      background: '#0B1F4B',
      foreground: '#F5F7FF',
      accent: '#C6F432',
      accentForeground: '#0B1F4B',
      ...shape
    }
  },
  {
    id: 'first_edition',
    name: 'First edition',
    theme: {
      background: '#FFFFFF',
      foreground: '#18181B',
      accent: '#B6250E',
      accentForeground: '#FFFFFF',
      ...shape
    }
  },
  {
    id: 'night_reading',
    name: 'Night reading',
    theme: {
      background: '#1B1B1F',
      foreground: '#F4F4F5',
      accent: '#FF8466',
      accentForeground: '#18181B',
      ...shape
    }
  },
  {
    id: 'old_library',
    name: 'Old library',
    theme: {
      background: '#123A2E',
      foreground: '#F3F7F2',
      accent: '#F2B84B',
      accentForeground: '#1E1A0E',
      ...shape
    }
  },
  {
    id: 'margin_notes',
    name: 'Margin notes',
    theme: {
      background: '#E9F1FB',
      foreground: '#15233B',
      accent: '#2348B8',
      accentForeground: '#FFFFFF',
      ...shape
    }
  },
  {
    id: 'plum_cloth',
    name: 'Plum cloth',
    theme: {
      background: '#3A1238',
      foreground: '#FBF1FA',
      accent: '#FFB3C7',
      accentForeground: '#3A1238',
      ...shape
    }
  }
];

export const DEFAULT_THEME = CARD_PALETTES[0].theme;
