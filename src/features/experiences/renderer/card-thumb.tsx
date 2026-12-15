import type { CardTheme } from '../contract/card-draft';
import { CardThemeContext } from './card-parts';
import { CardView, type CardViewData } from './card-view';

/** The width a card has on a 390-point phone, and the height most phones leave for it. */
export const CARD_WIDTH = 358;
export const CARD_HEIGHT = 580;

/** A card seen from far away. Decorative: the text beside it has to say which card it is. */
export function CardThumb({
  card,
  theme,
  width
}: {
  card: CardViewData;
  theme: CardTheme;
  width: number;
}) {
  const scale = width / CARD_WIDTH;
  return (
    <div
      aria-hidden
      inert
      className='pointer-events-none shrink-0 overflow-hidden'
      style={{
        width,
        height: CARD_HEIGHT * scale,
        borderRadius: Math.max(theme.radius * scale, 2)
      }}
    >
      <div style={{ width: CARD_WIDTH, scale, transformOrigin: 'top left' }}>
        <CardThemeContext value={theme}>
          <CardView
            card={card}
            style={{ height: CARD_HEIGHT, overflow: 'hidden', borderRadius: 0 }}
          />
        </CardThemeContext>
      </div>
    </div>
  );
}
