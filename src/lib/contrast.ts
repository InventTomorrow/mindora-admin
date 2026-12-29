const channel = (value: number) => {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
};

function luminance(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  const [red, green, blue] = [value >> 16, (value >> 8) & 255, value & 255].map(channel);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** WCAG contrast of two `#rrggbb` colours, from 1 to 21. Body text needs 4.5. */
export function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

export function mixHex(start: string, end: string, progress: number) {
  return (
    '#' +
    [1, 3, 5]
      .map((index) => {
        const from = Number.parseInt(start.slice(index, index + 2), 16);
        const to = Number.parseInt(end.slice(index, index + 2), 16);
        return Math.round(from + (to - from) * progress)
          .toString(16)
          .padStart(2, '0');
      })
      .join('')
  );
}

/** Check the colors between the stops as well as the stops themselves. */
export function gradientContrast(text: string, start: string, end: string) {
  return Math.min(
    ...Array.from({ length: 17 }, (_, step) => contrast(text, mixHex(start, end, step / 16)))
  );
}
